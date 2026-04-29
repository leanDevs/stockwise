export class UpdateProductDto {
  name?: string;
  sku?: string;
  description?: string;
  category?: string;
  supplier?: string;
  costPrice?: number;
  sellingPrice?: number;
  quantity?: number;
  reorderLevel?: number;
}
