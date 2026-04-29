import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from 'typeorm';
import { Product } from './product.entity';

export enum StockMovementType {
  DAMAGED = 'damaged',
  RETURNED = 'returned',
  EXPIRED = 'expired',
  ADJUSTMENT = 'adjustment',
  PURCHASE = 'purchase',
  SALE = 'sale',
}

@Entity()
export class StockMovement {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Product, (product) => product.movements, {
    onDelete: 'CASCADE',
  })
  product!: Product;

  @Column()
  productId!: number;

  @Column({ type: 'simple-enum', enum: StockMovementType })
  type!: StockMovementType;

  @Column('int')
  quantityChange!: number;

  @Column({ type: 'text', nullable: true })
  reason?: string;

  @CreateDateColumn()
  createdAt!: Date;
}
