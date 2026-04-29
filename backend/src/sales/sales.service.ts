import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between } from 'typeorm';
import { Sale } from './sale.entity';
import { SaleItem } from './sale-item.entity';
import { Product } from '../products/product.entity';
import { StockMovement, StockMovementType } from '../products/stock-movement.entity';
import { CreateSaleDto, SaleItemDto } from './dto/create-sale.dto';

@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
    @InjectRepository(SaleItem)
    private readonly saleItemRepository: Repository<SaleItem>,
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    @InjectRepository(StockMovement)
    private readonly stockMovementRepository: Repository<StockMovement>,
  ) {}

  async createSale(createSaleDto: CreateSaleDto): Promise<Sale> {
    if (!createSaleDto.items?.length) {
      throw new BadRequestException('Sale must include at least one product item');
    }

    const productIds = Array.from(new Set(createSaleDto.items.map((item) => item.productId)));
    const products = await this.productsRepository.findBy({ id: In(productIds) });

    if (products.length !== productIds.length) {
      throw new NotFoundException('One or more products in the sale were not found');
    }

    const productsById = new Map(products.map((product) => [product.id, product]));
    const saleItems: SaleItem[] = [];
    let totalAmount = 0;

    for (const item of createSaleDto.items) {
      if (item.quantity <= 0) {
        throw new BadRequestException('Sale item quantity must be greater than zero');
      }

      const product = productsById.get(item.productId);
      if (!product) {
        throw new NotFoundException(`Product with ID ${item.productId} not found`);
      }

      if (item.quantity > product.quantity) {
        throw new BadRequestException(`Not enough stock for product ${product.name}`);
      }

      const price = item.price ?? product.sellingPrice;
      const subtotal = Number((price * item.quantity).toFixed(2));
      totalAmount += subtotal;

      saleItems.push(
        this.saleItemRepository.create({
          product,
          productId: product.id,
          quantity: item.quantity,
          price,
          subtotal,
        }),
      );
      product.quantity -= item.quantity;
    }

    return this.salesRepository.manager.transaction(async (manager) => {
      await manager.save(products);
      const sale = manager.create(Sale, {
        totalAmount: Number(totalAmount.toFixed(2)),
        items: saleItems,
      });
      const savedSale = await manager.save(sale);

      const stockMovements = saleItems.map((item) =>
        manager.create(StockMovement, {
          product: item.product,
          productId: item.productId,
          type: StockMovementType.SALE,
          quantityChange: -item.quantity,
          reason: `Sale #${savedSale.id}`,
        }),
      );

      await manager.save(stockMovements);
      return savedSale;
    });
  }

  async findAll(): Promise<Sale[]> {
    return this.salesRepository.find({ order: { createdAt: 'DESC' } });
  }

  async getSalesBetween(start: Date, end: Date): Promise<Sale[]> {
    return this.salesRepository.find({
      where: { createdAt: Between(start, end) },
      order: { createdAt: 'DESC' },
    });
  }

  async getDailySales() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const sales = await this.getSalesBetween(start, end);
    const totalAmount = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    return {
      totalAmount: Number(totalAmount.toFixed(2)),
      totalTransactions: sales.length,
      sales,
    };
  }

  async getMonthlySales() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const sales = await this.getSalesBetween(start, end);
    const totalAmount = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    return {
      totalAmount: Number(totalAmount.toFixed(2)),
      totalTransactions: sales.length,
      sales,
    };
  }

  async getYearlySales() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    const end = new Date(now.getFullYear() + 1, 0, 1);
    const sales = await this.getSalesBetween(start, end);
    const totalAmount = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    return {
      totalAmount: Number(totalAmount.toFixed(2)),
      totalTransactions: sales.length,
      sales,
    };
  }
}
