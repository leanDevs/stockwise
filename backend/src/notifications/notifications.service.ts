import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationSeverity } from './notification.entity';
import { Product } from '../products/product.entity';
import { PurchaseOrder, PurchaseOrderStatus } from '../purchases/purchase-order.entity';
import { Expense } from '../expenses/expense.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { UserRole } from '../users/user.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    @InjectRepository(PurchaseOrder)
    private readonly purchasesRepository: Repository<PurchaseOrder>,
    @InjectRepository(Expense)
    private readonly expensesRepository: Repository<Expense>,
    @InjectRepository(Supplier)
    private readonly suppliersRepository: Repository<Supplier>,
  ) {}

  private getMonthRange() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    return {
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
    };
  }

  private async ensureNotification(
    code: string,
    title: string,
    message: string,
    severity: NotificationSeverity,
    targetRole: UserRole | null,
  ) {
    const existing = await this.notificationsRepository.findOne({ where: { code } });
    if (existing) {
      existing.title = title;
      existing.message = message;
      existing.severity = severity;
      existing.targetRole = targetRole;
      return this.notificationsRepository.save(existing);
    }

    return this.notificationsRepository.save(
      this.notificationsRepository.create({
        code,
        title,
        message,
        severity,
        targetRole,
      }),
    );
  }

  async syncSystemNotifications() {
    const { start: monthStart, end: monthEnd } = this.getMonthRange();
    const lowStock = await this.productsRepository
      .createQueryBuilder('product')
      .where('product.quantity <= product.reorderLevel')
      .andWhere('product.quantity > 0')
      .getMany();
    const outOfStock = await this.productsRepository.find({ where: { quantity: 0 } });
    const pendingPurchases = await this.purchasesRepository.find({
      where: [{ status: PurchaseOrderStatus.PENDING }, { status: PurchaseOrderStatus.PARTIALLY_RECEIVED }],
      order: { expectedDate: 'ASC' },
      take: 5,
    });
    const thisMonthExpenseSummary = await this.expensesRepository
      .createQueryBuilder('expense')
      .select('COALESCE(SUM(expense.amount), 0)', 'total')
      .where('expense.expenseDate >= :start', { start: monthStart })
      .andWhere('expense.expenseDate < :end', { end: monthEnd })
      .getRawOne<{ total: number }>();
    const suppliers = await this.suppliersRepository.find({
      relations: ['purchaseOrders'],
      where: { isActive: true },
    });
    const overdueSuppliers = suppliers.filter((supplier) => {
      if (supplier.outstandingBalance <= 0 || supplier.purchaseOrders.length === 0) {
        return false;
      }

      const oldestOrder = supplier.purchaseOrders
        .map((purchaseOrder) => new Date(purchaseOrder.createdAt))
        .sort((a, b) => a.getTime() - b.getTime())[0];

      if (!oldestOrder) {
        return false;
      }

      const dueDate = new Date(oldestOrder);
      dueDate.setDate(dueDate.getDate() + supplier.paymentTermsDays);
      return dueDate < new Date();
    });

    const actions: Promise<unknown>[] = [];

    if (lowStock.length > 0) {
      actions.push(
        this.ensureNotification(
          'low-stock-summary',
          'Low stock reminder',
          `${lowStock.length} product(s) are at or below reorder level.`,
          NotificationSeverity.WARNING,
          UserRole.INVENTORY_STAFF,
        ),
      );
    }

    if (outOfStock.length > 0) {
      actions.push(
        this.ensureNotification(
          'out-of-stock-summary',
          'Out of stock alert',
          `${outOfStock.length} product(s) are currently out of stock.`,
          NotificationSeverity.CRITICAL,
          UserRole.INVENTORY_STAFF,
        ),
      );
    }

    if (pendingPurchases.length > 0) {
      actions.push(
        this.ensureNotification(
          'pending-purchases-summary',
          'Restock alert',
          `${pendingPurchases.length} purchase order(s) are still pending or partially received.`,
          NotificationSeverity.INFO,
          UserRole.ADMIN,
        ),
      );
    }

    if (overdueSuppliers.length > 0) {
      actions.push(
        this.ensureNotification(
          'overdue-supplier-payments',
          'Supplier payment overdue',
          `${overdueSuppliers.length} supplier account(s) are past payment terms with outstanding balances.`,
          NotificationSeverity.WARNING,
          UserRole.ADMIN,
        ),
      );
    }

    actions.push(
      this.ensureNotification(
        'monthly-expense-summary',
        'Monthly expense summary reminder',
        `Current month expenses total ${Number(thisMonthExpenseSummary?.total || 0).toFixed(2)}.`,
        NotificationSeverity.INFO,
        UserRole.ADMIN,
      ),
    );

    await Promise.all(actions);
  }

  async findAll(role?: UserRole) {
    await this.syncSystemNotifications();
    const notifications = await this.notificationsRepository.find({
      order: { createdAt: 'DESC' },
    });

    if (!role || role === UserRole.ADMIN) {
      return notifications;
    }

    return notifications.filter(
      (notification) => !notification.targetRole || notification.targetRole === role,
    );
  }

  async markRead(id: number) {
    const notification = await this.notificationsRepository.findOne({ where: { id } });
    if (!notification) {
      return { updated: false };
    }
    notification.isRead = true;
    await this.notificationsRepository.save(notification);
    return notification;
  }
}
