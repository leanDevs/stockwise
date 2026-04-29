import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductCategory } from './product.entity';
import { StockMovementType } from './stock-movement.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.INVENTORY_STAFF)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('low-stock')
  getLowStock() {
    return this.productsService.getLowStock();
  }

  @Get('out-of-stock')
  getOutOfStock() {
    return this.productsService.getOutOfStock();
  }

  @Get('movements')
  getMovements(@Query('productId') productId?: string) {
    return this.productsService.getStockMovements(
      productId ? +productId : undefined,
    );
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.INVENTORY_STAFF, UserRole.CASHIER)
  findAll(
    @Query('search') search?: string,
    @Query('category') category?: string,
  ) {
    const categoryValue =
      category &&
      (Object.values(ProductCategory) as string[]).includes(category)
        ? (category as ProductCategory)
        : undefined;

    return this.productsService.findAll({ search, category: categoryValue });
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.INVENTORY_STAFF, UserRole.CASHIER)
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(+id);
  }

  @Post()
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateProductDto: UpdateProductDto) {
    return this.productsService.update(+id, updateProductDto);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() body: { isActive?: boolean },
  ) {
    if (typeof body?.isActive !== 'boolean') {
      throw new BadRequestException('isActive must be a boolean');
    }

    return this.productsService.setActiveStatus(+id, body.isActive);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productsService.remove(+id);
  }

  @Get(':id/movements')
  getMovementsByProduct(@Param('id') id: string) {
    return this.productsService.getStockMovements(+id);
  }

  @Post(':id/adjust-stock')
  adjustStock(
    @Param('id') id: string,
    @Body()
    body: { quantityChange: number; type: StockMovementType; reason?: string },
  ) {
    return this.productsService.adjustStock(
      +id,
      body.quantityChange,
      body.type,
      body.reason,
    );
  }
}
