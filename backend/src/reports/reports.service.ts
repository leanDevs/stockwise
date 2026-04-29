import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../products/product.entity';
import { Sale } from '../sales/sale.entity';
import { SaleItem } from '../sales/sale-item.entity';
import { PurchaseOrder } from '../purchases/purchase-order.entity';
import { Expense } from '../expenses/expense.entity';

interface ReportFilters {
  from?: string;
  to?: string;
  category?: string;
  limit?: number;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
    @InjectRepository(SaleItem)
    private readonly saleItemsRepository: Repository<SaleItem>,
    @InjectRepository(PurchaseOrder)
    private readonly purchasesRepository: Repository<PurchaseOrder>,
    @InjectRepository(Expense)
    private readonly expensesRepository: Repository<Expense>,
  ) {}

  private getStartDate(value: string) {
    return new Date(`${value}T00:00:00.000Z`);
  }

  private getEndDateExclusive(value: string) {
    const date = new Date(`${value}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + 1);
    return date;
  }

  private applyDateTimeRange(
    query: { andWhere: (sql: string, params?: Record<string, unknown>) => unknown },
    column: string,
    filters?: ReportFilters,
  ) {
    if (filters?.from) {
      query.andWhere(`${column} >= :from`, { from: this.getStartDate(filters.from) });
    }

    if (filters?.to) {
      query.andWhere(`${column} < :to`, { to: this.getEndDateExclusive(filters.to) });
    }
  }

  private applyDateRange(
    query: { andWhere: (sql: string, params?: Record<string, unknown>) => unknown },
    column: string,
    filters?: ReportFilters,
  ) {
    if (filters?.from) {
      query.andWhere(`${column} >= :from`, { from: filters.from });
    }

    if (filters?.to) {
      query.andWhere(`${column} <= :to`, { to: filters.to });
    }
  }

  async getInventoryReport(filters?: ReportFilters) {
    const query = this.productsRepository
      .createQueryBuilder('product')
      .orderBy('product.quantity', 'ASC');

    if (filters?.category) {
      query.where('product.category = :category', { category: filters.category });
    }

    const products = await query.getMany();
    return {
      totalProducts: products.length,
      totalUnits: products.reduce((sum, product) => sum + product.quantity, 0),
      inventoryValue: Number(
        products.reduce((sum, product) => sum + product.quantity * product.costPrice, 0).toFixed(2),
      ),
      products,
    };
  }

  async getLowStockReport(filters?: ReportFilters) {
    const query = this.productsRepository
      .createQueryBuilder('product')
      .where('product.quantity <= product.reorderLevel')
      .orderBy('product.quantity', 'ASC');

    if (filters?.category) {
      query.andWhere('product.category = :category', { category: filters.category });
    }

    const products = await query.getMany();
    return { count: products.length, products };
  }

  async getSalesReport(filters?: ReportFilters) {
    const query = this.salesRepository
      .createQueryBuilder('sale')
      .orderBy('sale.createdAt', 'DESC');

    this.applyDateTimeRange(query, 'sale.createdAt', filters);

    const sales = await query.getMany();
    const totalSales = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    return {
      totalSales: Number(totalSales.toFixed(2)),
      totalTransactions: sales.length,
      sales,
    };
  }

  async getPurchasesReport(filters?: ReportFilters) {
    const query = this.purchasesRepository
      .createQueryBuilder('purchase')
      .orderBy('purchase.createdAt', 'DESC');

    this.applyDateTimeRange(query, 'purchase.createdAt', filters);

    const purchases = await query.getMany();
    const totalPurchases = purchases.reduce((sum, purchase) => sum + purchase.totalAmount, 0);
    return {
      totalPurchases: Number(totalPurchases.toFixed(2)),
      totalOrders: purchases.length,
      purchases,
    };
  }

  async getExpensesReport(filters?: ReportFilters) {
    const query = this.expensesRepository
      .createQueryBuilder('expense')
      .orderBy('expense.expenseDate', 'DESC');

    this.applyDateRange(query, 'expense.expenseDate', filters);

    if (filters?.category) {
      query.andWhere('expense.category = :category', { category: filters.category });
    }

    const expenses = await query.getMany();
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    return {
      totalExpenses: Number(totalExpenses.toFixed(2)),
      totalEntries: expenses.length,
      expenses,
    };
  }

  async getProfitSummary(filters?: ReportFilters) {
    const [salesReport, expensesReport] = await Promise.all([
      this.getSalesReport(filters),
      this.getExpensesReport(filters),
    ]);

    const totalSales = salesReport.totalSales;
    const totalExpenses = expensesReport.totalExpenses;

    return {
      totalSales: Number(totalSales.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      profit: Number((totalSales - totalExpenses).toFixed(2)),
    };
  }

  async getMovementReport(direction: 'fast' | 'slow', filters?: ReportFilters) {
    const limit = filters?.limit && filters.limit > 0 ? filters.limit : 5;

    const query = this.saleItemsRepository
      .createQueryBuilder('item')
      .leftJoin('item.product', 'product')
      .leftJoin('item.sale', 'sale')
      .select('item.productId', 'productId')
      .addSelect('product.name', 'name')
      .addSelect('SUM(item.quantity)', 'quantitySold')
      .groupBy('item.productId')
      .addGroupBy('product.name')
      .orderBy('SUM(item.quantity)', direction === 'fast' ? 'DESC' : 'ASC')
      .limit(limit);

    this.applyDateTimeRange(query, 'sale.createdAt', filters);

    if (filters?.category) {
      query.andWhere('product.category = :category', { category: filters.category });
    }

    const rows = await query.getRawMany<{ productId: number; name: string; quantitySold: number }>();
    return rows.map((row) => ({
      ...row,
      quantitySold: Number(row.quantitySold),
    }));
  }
}
