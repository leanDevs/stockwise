import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Product } from '../products/product.entity';
import { StockMovement } from '../products/stock-movement.entity';
import { Sale } from '../sales/sale.entity';
import { PurchaseOrder } from '../purchases/purchase-order.entity';
import { Expense } from '../expenses/expense.entity';
import { Notification } from '../notifications/notification.entity';
import { Supplier } from '../suppliers/supplier.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      StockMovement,
      Sale,
      PurchaseOrder,
      Expense,
      Notification,
      Supplier,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
