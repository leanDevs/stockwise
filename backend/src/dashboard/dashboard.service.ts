import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Product } from '../products/product.entity';
import { StockMovement } from '../products/stock-movement.entity';
import { Sale } from '../sales/sale.entity';
import { PurchaseOrder, PurchaseOrderStatus } from '../purchases/purchase-order.entity';
import { Expense } from '../expenses/expense.entity';
import { Notification } from '../notifications/notification.entity';
import { Supplier } from '../suppliers/supplier.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    @InjectRepository(StockMovement)
    private readonly movementsRepository: Repository<StockMovement>,
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
    @InjectRepository(PurchaseOrder)
    private readonly purchasesRepository: Repository<PurchaseOrder>,
    @InjectRepository(Expense)
    private readonly expensesRepository: Repository<Expense>,
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,
    @InjectRepository(Supplier)
    private readonly suppliersRepository: Repository<Supplier>,
  ) {}

  private getTodayRange() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    return { start, end };
  }

  private getMonthRange() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    return { start, end };
  }

  async getSummary() {
    const { start: todayStart, end: todayEnd } = this.getTodayRange();
    const { start: monthStart, end: monthEnd } = this.getMonthRange();
    const monthStartDate = monthStart.toISOString().slice(0, 10);
    const monthEndDate = monthEnd.toISOString().slice(0, 10);

    const [
      products,
      lowStock,
      outOfStock,
      todaySales,
      monthSales,
      pendingPurchases,
      expensesMonth,
      notifications,
      suppliers,
    ] = await Promise.all([
      this.productsRepository.count(),
      this.productsRepository
        .createQueryBuilder('product')
        .where('product.quantity <= product.reorderLevel')
        .andWhere('product.quantity > 0')
        .getCount(),
      this.productsRepository.count({ where: { quantity: 0 } }),
      this.salesRepository
        .createQueryBuilder('sale')
        .select('COALESCE(SUM(sale.totalAmount), 0)', 'total')
        .where('sale.createdAt >= :start', { start: todayStart })
        .andWhere('sale.createdAt < :end', { end: todayEnd })
        .getRawOne<{ total: number }>(),
      this.salesRepository
        .createQueryBuilder('sale')
        .select('COALESCE(SUM(sale.totalAmount), 0)', 'total')
        .where('sale.createdAt >= :start', { start: monthStart })
        .andWhere('sale.createdAt < :end', { end: monthEnd })
        .getRawOne<{ total: number }>(),
      this.purchasesRepository.count({
        where: [
          { status: PurchaseOrderStatus.PENDING },
          { status: PurchaseOrderStatus.PARTIALLY_RECEIVED },
        ],
      }),
      this.expensesRepository
        .createQueryBuilder('expense')
        .select('COALESCE(SUM(expense.amount), 0)', 'total')
        .where('expense.expenseDate >= :start', { start: monthStartDate })
        .andWhere('expense.expenseDate < :end', { end: monthEndDate })
        .getRawOne<{ total: number }>(),
      this.notificationsRepository.count({ where: { isRead: false } }),
      this.suppliersRepository.count(),
    ]);

    return {
      totals: {
        products,
        lowStock,
        outOfStock,
        suppliers,
        todaySales: Number(todaySales?.total || 0),
        monthlySales: Number(monthSales?.total || 0),
        pendingPurchases,
        monthlyExpenses: Number(expensesMonth?.total || 0),
        unreadNotifications: notifications,
      },
      pendingTasks: {
        lowStock,
        outOfStock,
        pendingPurchases,
        unreadNotifications: notifications,
      },
    };
  }

  async getActivity() {
    const [recentMovements, recentSales, recentPurchases, recentNotifications] =
      await Promise.all([
        this.movementsRepository.find({
          relations: ['product'],
          order: { createdAt: 'DESC' },
          take: 6,
        }),
        this.salesRepository.find({ order: { createdAt: 'DESC' }, take: 5 }),
        this.purchasesRepository.find({ order: { createdAt: 'DESC' }, take: 5 }),
        this.notificationsRepository.find({ order: { createdAt: 'DESC' }, take: 6 }),
      ]);

    return {
      recentMovements,
      recentSales,
      recentPurchases,
      recentNotifications,
    };
  }
}
