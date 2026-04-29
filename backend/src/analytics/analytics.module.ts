import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { Sale } from '../sales/sale.entity';
import { Expense } from '../expenses/expense.entity';
import { Product } from '../products/product.entity';
import { PurchaseOrder } from '../purchases/purchase-order.entity';
import { SaleItem } from '../sales/sale-item.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Sale, Expense, Product, PurchaseOrder, SaleItem])],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
