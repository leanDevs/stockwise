import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { PurchaseOrder } from '../purchases/purchase-order.entity';

@Entity()
export class Supplier {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  name!: string;

  @Column({ default: '' })
  contactPerson!: string;

  @Column({ default: '' })
  phone!: string;

  @Column({ default: '' })
  email!: string;

  @Column({ type: 'text', default: '' })
  address!: string;

  @Column({ default: 30 })
  paymentTermsDays!: number;

  @Column('float', { default: 0 })
  outstandingBalance!: number;

  @Column({ default: true })
  isActive!: boolean;

  @OneToMany(() => PurchaseOrder, (purchaseOrder) => purchaseOrder.supplier)
  purchaseOrders!: PurchaseOrder[];
}
