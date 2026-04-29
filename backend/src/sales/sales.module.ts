import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SalesService } from './sales.service';
import { SalesController } from './sales.controller';
import { Sale } from './sale.entity';
import { SaleItem } from './sale-item.entity';
import { Product } from '../products/product.entity';
import { StockMovement } from '../products/stock-movement.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Sale, SaleItem, Product, StockMovement])],
  controllers: [SalesController],
  providers: [SalesService],
})
export class SalesModule {}
