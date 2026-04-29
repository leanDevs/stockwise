import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { PurchaseOrder, PurchaseOrderStatus } from './purchase-order.entity';
import { PurchaseOrderItem } from './purchase-order-item.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { Product } from '../products/product.entity';
import { StockMovement, StockMovementType } from '../products/stock-movement.entity';

interface CreatePurchaseItemInput {
  productId: number;
  quantity: number;
  unitCost: number;
}

interface ReceivePurchaseItemInput {
  itemId: number;
  quantity: number;
}

@Injectable()
export class PurchasesService {
  constructor(
    @InjectRepository(PurchaseOrder)
    private readonly purchasesRepository: Repository<PurchaseOrder>,
    @InjectRepository(PurchaseOrderItem)
    private readonly purchaseItemsRepository: Repository<PurchaseOrderItem>,
    @InjectRepository(Supplier)
    private readonly suppliersRepository: Repository<Supplier>,
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    @InjectRepository(StockMovement)
    private readonly stockMovementsRepository: Repository<StockMovement>,
  ) {}

  findAll() {
    return this.purchasesRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: number) {
    const purchaseOrder = await this.purchasesRepository.findOne({ where: { id } });
    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order not found');
    }
    return purchaseOrder;
  }

  async create(body: {
    supplierId: number;
    notes?: string;
    expectedDate?: string;
    items: CreatePurchaseItemInput[];
  }) {
    if (!body.items?.length) {
      throw new BadRequestException('Purchase order must contain at least one item');
    }

    const supplier = await this.suppliersRepository.findOne({
      where: { id: body.supplierId },
    });
    if (!supplier) {
      throw new NotFoundException('Supplier not found');
    }

    const productIds = body.items.map((item) => item.productId);
    const products = await this.productsRepository.findBy({ id: In(productIds) });
    const productsById = new Map(products.map((product) => [product.id, product]));

    const items = body.items.map((item) => {
      const product = productsById.get(item.productId);
      if (!product) {
        throw new NotFoundException(`Product ${item.productId} not found`);
      }

      return this.purchaseItemsRepository.create({
        product,
        productId: product.id,
        orderedQuantity: item.quantity,
        receivedQuantity: 0,
        unitCost: item.unitCost,
        subtotal: Number((item.quantity * item.unitCost).toFixed(2)),
      });
    });

    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
    supplier.outstandingBalance = Number((supplier.outstandingBalance + totalAmount).toFixed(2));

    const purchaseOrder = this.purchasesRepository.create({
      supplier,
      supplierId: supplier.id,
      items,
      notes: body.notes || '',
      expectedDate: body.expectedDate || null,
      totalAmount: Number(totalAmount.toFixed(2)),
      status: PurchaseOrderStatus.PENDING,
    });

    await this.suppliersRepository.save(supplier);
    return this.purchasesRepository.save(purchaseOrder);
  }

  async receiveOrder(
    id: number,
    body?: { items?: ReceivePurchaseItemInput[] },
  ) {
    const purchaseOrder = await this.findOne(id);
    if (purchaseOrder.status === PurchaseOrderStatus.RECEIVED) {
      throw new BadRequestException('Purchase order is already fully received');
    }

    const productUpdates: Product[] = [];
    const stockMovements: StockMovement[] = [];

    for (const item of purchaseOrder.items) {
      const requested =
        body?.items?.find((entry) => entry.itemId === item.id)?.quantity ??
        item.orderedQuantity - item.receivedQuantity;

      if (requested <= 0) {
        continue;
      }

      const remaining = item.orderedQuantity - item.receivedQuantity;
      if (requested > remaining) {
        throw new BadRequestException('Receive quantity cannot exceed remaining quantity');
      }

      item.receivedQuantity += requested;
      item.product.quantity += requested;
      productUpdates.push(item.product);
      stockMovements.push(
        this.stockMovementsRepository.create({
          product: item.product,
          productId: item.product.id,
          type: StockMovementType.PURCHASE,
          quantityChange: requested,
          reason: `Purchase order #${purchaseOrder.id}`,
        }),
      );
    }

    const receivedAll = purchaseOrder.items.every(
      (item) => item.receivedQuantity >= item.orderedQuantity,
    );
    purchaseOrder.status = receivedAll
      ? PurchaseOrderStatus.RECEIVED
      : PurchaseOrderStatus.PARTIALLY_RECEIVED;
    purchaseOrder.receivedAt = receivedAll ? new Date() : purchaseOrder.receivedAt;

    await this.productsRepository.save(productUpdates);
    await this.purchaseItemsRepository.save(purchaseOrder.items);
    await this.stockMovementsRepository.save(stockMovements);
    return this.purchasesRepository.save(purchaseOrder);
  }
}
