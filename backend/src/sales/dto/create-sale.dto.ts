export class SaleItemDto {
  productId!: number;
  quantity!: number;
  price?: number;
}

export class CreateSaleDto {
  items!: SaleItemDto[];
}
