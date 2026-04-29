import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, QueryFailedError } from 'typeorm';
import { Product, ProductCategory } from './product.entity';
import { StockMovement, StockMovementType } from './stock-movement.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
    @InjectRepository(StockMovement)
    private stockMovementRepository: Repository<StockMovement>,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    const existingProduct = await this.findBySku(createProductDto.sku);

    if (existingProduct) {
      if (!existingProduct.isActive) {
        Object.assign(existingProduct, createProductDto as Partial<Product>, {
          isActive: true,
        });
        return this.productsRepository.save(existingProduct);
      }

      throw new BadRequestException('SKU already exists');
    }

    const product = this.productsRepository.create(createProductDto);
    return this.productsRepository.save(product);
  }

  async findBySku(sku: string): Promise<Product | null> {
    return this.productsRepository.findOne({ where: { sku } });
  }

  async ensureProduct(createProductDto: CreateProductDto): Promise<Product> {
    const existing = await this.findBySku(createProductDto.sku);
    if (!existing) {
      return this.create(createProductDto);
    }

    Object.assign(existing, createProductDto, { isActive: true });
    return this.productsRepository.save(existing);
  }

  async findAll(options?: {
    search?: string;
    category?: ProductCategory;
    isActive?: boolean;
  }): Promise<Product[]> {
    const where: Partial<Product> = {
      isActive: options?.isActive ?? true,
    };

    if (options?.category) {
      where.category = options.category;
    }

    if (options?.search) {
      return this.productsRepository.find({
        where: [
          { ...where, name: Like(`%${options.search}%`) },
          { ...where, sku: Like(`%${options.search}%`) },
          { ...where, supplier: Like(`%${options.search}%`) },
        ],
        order: { name: 'ASC' },
      });
    }

    return this.productsRepository.find({ where, order: { name: 'ASC' } });
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productsRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return product;
  }

  async update(
    id: number,
    updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    const product = await this.findOne(id);
    Object.assign(product, updateProductDto as Partial<Product>);
    return this.productsRepository.save(product);
  }

  async setActiveStatus(id: number, isActive: boolean): Promise<Product> {
    const product = await this.findOne(id);
    product.isActive = isActive;
    return this.productsRepository.save(product);
  }

  async remove(id: number): Promise<void> {
    const product = await this.findOne(id);
    try {
      await this.productsRepository.remove(product);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = (error as any)?.driverError;
        const code = String(driverError?.code ?? driverError?.errno ?? '');
        const message = String(driverError?.message ?? '');

        const isForeignKeyConstraintError =
          code === 'ER_ROW_IS_REFERENCED_2' ||
          code === '1451' ||
          code === '23503' ||
          code === 'SQLITE_CONSTRAINT' ||
          /foreign key|constraint/i.test(message);

        if (isForeignKeyConstraintError) {
          product.isActive = false;
          await this.productsRepository.save(product);
          return;
        }
      }

      throw error;
    }
  }

  async getLowStock(): Promise<Product[]> {
    return this.productsRepository
      .createQueryBuilder('product')
      .where('product.quantity <= product.reorderLevel')
      .andWhere('product.isActive = :isActive', { isActive: true })
      .orderBy('product.quantity', 'ASC')
      .getMany();
  }

  async getOutOfStock(): Promise<Product[]> {
    return this.productsRepository.find({
      where: { quantity: 0, isActive: true },
    });
  }

  async getStockMovements(productId?: number): Promise<StockMovement[]> {
    const query = this.stockMovementRepository
      .createQueryBuilder('movement')
      .leftJoinAndSelect('movement.product', 'product')
      .orderBy('movement.createdAt', 'DESC');

    if (productId) {
      query.where('movement.productId = :productId', { productId });
    }

    return query.getMany();
  }

  async adjustStock(
    productId: number,
    quantityChange: number,
    type: StockMovementType,
    reason?: string,
  ): Promise<Product> {
    if (quantityChange === 0) {
      throw new BadRequestException('Quantity change must not be 0');
    }

    const product = await this.findOne(productId);
    const newQuantity = product.quantity + quantityChange;

    if (newQuantity < 0) {
      throw new BadRequestException('Resulting quantity cannot be negative');
    }

    product.quantity = newQuantity;
    await this.productsRepository.save(product);

    const movement = this.stockMovementRepository.create({
      product,
      productId: product.id,
      type,
      quantityChange,
      reason,
    });

    await this.stockMovementRepository.save(movement);

    return product;
  }
}
