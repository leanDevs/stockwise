import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { StockMovement } from './stock-movement.entity';

export enum ProductCategory {
  TOOLS = 'Tools',
  PLUMBING = 'Plumbing',
  ELECTRICAL = 'Electrical',
  PAINT = 'Paint',
  CONSTRUCTION_MATERIALS = 'Construction Materials',
}

@Entity()
export class Product {
  @PrimaryGeneratedColumn()
  id!: number;

  @OneToMany(() => StockMovement, (movement) => movement.product, {
    cascade: true,
  })
  movements!: StockMovement[];

  @Column()
  name!: string;

  @Column({ unique: true })
  sku!: string;

  @Column({ nullable: true, type: 'text' })
  description?: string;

  @Column({
    type: 'simple-enum',
    enum: ProductCategory,
  })
  category!: ProductCategory;

  @Column()
  supplier!: string;

  @Column('float')
  costPrice!: number;

  @Column('float')
  sellingPrice!: number;

  @Column('int')
  quantity!: number;

  @Column('int')
  reorderLevel!: number;

  @Column({ default: true })
  isActive!: boolean;
}
