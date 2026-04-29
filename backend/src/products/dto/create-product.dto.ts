import { ProductCategory } from '../product.entity';

export class CreateProductDto {
  name!: string;
  sku!: string;
  description?: string;
  category!: ProductCategory;
  supplier!: string;
  costPrice!: number;
  sellingPrice!: number;
  quantity!: number;
  reorderLevel!: number;
}
