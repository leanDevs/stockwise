import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { PurchaseOrder } from './purchase-order.entity';
import { Product } from '../products/product.entity';

@Entity()
export class PurchaseOrderItem {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => PurchaseOrder, (purchaseOrder) => purchaseOrder.items, {
    onDelete: 'CASCADE',
  })
  purchaseOrder!: PurchaseOrder;

  @Column()
  purchaseOrderId!: number;

  @ManyToOne(() => Product, {
    eager: true,
    onDelete: 'RESTRICT',
  })
  product!: Product;

  @Column()
  productId!: number;

  @Column('int')
  orderedQuantity!: number;

  @Column('int', { default: 0 })
  receivedQuantity!: number;

  @Column('float')
  unitCost!: number;

  @Column('float')
  subtotal!: number;
}
