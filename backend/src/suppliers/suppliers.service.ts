import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Supplier } from './supplier.entity';
import { PurchaseOrder } from '../purchases/purchase-order.entity';

@Injectable()
export class SuppliersService {
  constructor(
    @InjectRepository(Supplier)
    private readonly suppliersRepository: Repository<Supplier>,
    @InjectRepository(PurchaseOrder)
    private readonly purchaseOrdersRepository: Repository<PurchaseOrder>,
  ) {}

  findAll() {
    return this.suppliersRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(id: number) {
    const supplier = await this.suppliersRepository.findOne({ where: { id } });
    if (!supplier) {
      throw new NotFoundException('Supplier not found');
    }
    return supplier;
  }

  create(body: Partial<Supplier>) {
    const supplier = this.suppliersRepository.create({
      name: body.name || '',
      contactPerson: body.contactPerson || '',
      phone: body.phone || '',
      email: body.email || '',
      address: body.address || '',
      paymentTermsDays: body.paymentTermsDays ?? 30,
      outstandingBalance: body.outstandingBalance ?? 0,
      isActive: body.isActive ?? true,
    });
    return this.suppliersRepository.save(supplier);
  }

  async update(id: number, body: Partial<Supplier>) {
    const supplier = await this.findOne(id);
    Object.assign(supplier, body);
    return this.suppliersRepository.save(supplier);
  }

  async remove(id: number) {
    const supplier = await this.findOne(id);
    try {
      await this.suppliersRepository.remove(supplier);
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
          throw new BadRequestException(
            'Cannot delete this supplier because it is already used in purchase orders. Pause the supplier instead.',
          );
        }
      }

      throw error;
    }

    return { deleted: true };
  }

  async getTransactionHistory(id: number) {
    await this.findOne(id);
    return this.purchaseOrdersRepository.find({
      where: { supplierId: id },
      relations: ['items', 'items.product', 'supplier'],
      order: { createdAt: 'DESC' },
    });
  }
}
