import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Supplier } from '../suppliers/supplier.entity';
import { PurchaseOrderItem } from './purchase-order-item.entity';

export enum PurchaseOrderStatus {
  PENDING = 'pending',
  PARTIALLY_RECEIVED = 'partially_received',
  RECEIVED = 'received',
  CANCELLED = 'cancelled',
}

@Entity()
export class PurchaseOrder {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Supplier, (supplier) => supplier.purchaseOrders, {
    eager: true,
    onDelete: 'RESTRICT',
  })
  supplier!: Supplier;

  @Column()
  supplierId!: number;

  @OneToMany(() => PurchaseOrderItem, (item) => item.purchaseOrder, {
    cascade: true,
    eager: true,
  })
  items!: PurchaseOrderItem[];

  @Column({ type: 'simple-enum', enum: PurchaseOrderStatus, default: PurchaseOrderStatus.PENDING })
  status!: PurchaseOrderStatus;

  @Column('float', { default: 0 })
  totalAmount!: number;

  @Column({ type: 'text', default: '' })
  notes!: string;

  @Column({ type: 'date', nullable: true })
  expectedDate!: string | null;

  @Column({ type: 'datetime', nullable: true })
  receivedAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;
}
