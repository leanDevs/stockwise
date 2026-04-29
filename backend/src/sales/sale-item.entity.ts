import { Entity, PrimaryGeneratedColumn, ManyToOne, Column } from 'typeorm';
import { Sale } from './sale.entity';
import { Product } from '../products/product.entity';

@Entity()
export class SaleItem {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Sale, (sale) => sale.items, {
    onDelete: 'CASCADE',
  })
  sale!: Sale;

  @Column()
  saleId!: number;

  @ManyToOne(() => Product, {
    eager: true,
    onDelete: 'RESTRICT',
  })
  product!: Product;

  @Column()
  productId!: number;

  @Column('int')
  quantity!: number;

  @Column('float')
  price!: number;

  @Column('float')
  subtotal!: number;
}
