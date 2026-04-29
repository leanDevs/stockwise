import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Sale } from '../sales/sale.entity';
import { Expense } from '../expenses/expense.entity';
import { Product } from '../products/product.entity';
import { PurchaseOrder } from '../purchases/purchase-order.entity';
import { SaleItem } from '../sales/sale-item.entity';

interface AnalyticsFilters {
  from?: string;
  to?: string;
  category?: string;
  limit?: number;
  granularity?: 'daily' | 'weekly' | 'monthly';
}

export interface TrendResponse {
  labels: string[];
  series: Array<{ name: string; data: number[] }>;
  comparison: {
    currentTotal: number;
    previousTotal: number;
    delta: number;
    deltaPercent: number | null;
  };
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
    @InjectRepository(Expense)
    private readonly expensesRepository: Repository<Expense>,
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    @InjectRepository(PurchaseOrder)
    private readonly purchasesRepository: Repository<PurchaseOrder>,
    @InjectRepository(SaleItem)
    private readonly saleItemsRepository: Repository<SaleItem>,
  ) {}

  private getRange(filters?: AnalyticsFilters) {
    if (filters?.from || filters?.to) {
      const start = filters?.from
        ? new Date(`${filters.from}T00:00:00.000Z`)
        : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const end = filters?.to
        ? new Date(`${filters.to}T23:59:59.999Z`)
        : new Date();
      return { start, end };
    }

    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }

  private getPreviousRange(start: Date, end: Date) {
    const duration = end.getTime() - start.getTime();
    const previousEnd = new Date(start.getTime());
    const previousStart = new Date(start.getTime() - duration);
    return { previousStart, previousEnd };
  }

  private buildTimeBuckets(
    start: Date,
    end: Date,
    granularity: 'daily' | 'weekly' | 'monthly' = 'daily',
  ) {
    const buckets: Array<{ key: string; label: string; start: Date; end: Date }> = [];
    const cursor = new Date(start);

    while (cursor <= end) {
      const bucketStart = new Date(cursor);
      const bucketEnd = new Date(cursor);

      if (granularity === 'monthly') {
        bucketEnd.setMonth(bucketEnd.getMonth() + 1);
        bucketEnd.setDate(1);
      } else if (granularity === 'weekly') {
        bucketEnd.setDate(bucketEnd.getDate() + 7);
      } else {
        bucketEnd.setDate(bucketEnd.getDate() + 1);
      }

      const label =
        granularity === 'monthly'
          ? bucketStart.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
          : bucketStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      buckets.push({
        key: bucketStart.toISOString(),
        label,
        start: bucketStart,
        end: bucketEnd,
      });

      cursor.setTime(bucketEnd.getTime());
    }

    return buckets;
  }

  private sumByBuckets<T extends { createdAt?: Date | string; expenseDate?: string; totalAmount?: number; amount?: number }>(
    rows: T[],
    buckets: Array<{ label: string; start: Date; end: Date }>,
    valueGetter: (row: T) => number,
    dateGetter: (row: T) => Date,
  ) {
    return buckets.map((bucket) =>
      Number(
        rows
          .filter((row) => {
            const valueDate = dateGetter(row);
            return valueDate >= bucket.start && valueDate < bucket.end;
          })
          .reduce((sum, row) => sum + valueGetter(row), 0)
          .toFixed(2),
      ),
    );
  }

  private buildComparison(currentTotal: number, previousTotal: number) {
    const delta = Number((currentTotal - previousTotal).toFixed(2));
    const deltaPercent =
      previousTotal === 0 ? null : Number((((currentTotal - previousTotal) / previousTotal) * 100).toFixed(2));

    return {
      currentTotal: Number(currentTotal.toFixed(2)),
      previousTotal: Number(previousTotal.toFixed(2)),
      delta,
      deltaPercent,
    };
  }

  async getSalesTrend(filters?: AnalyticsFilters): Promise<TrendResponse> {
    const { start, end } = this.getRange(filters);
    const { previousStart, previousEnd } = this.getPreviousRange(start, end);
    const buckets = this.buildTimeBuckets(start, end, filters?.granularity || 'daily');
    const [sales, previousSales] = await Promise.all([
      this.salesRepository.find({
        where: { createdAt: Between(start, end) },
        order: { createdAt: 'ASC' },
      }),
      this.salesRepository.find({
        where: { createdAt: Between(previousStart, previousEnd) },
        order: { createdAt: 'ASC' },
      }),
    ]);

    const currentSeries = this.sumByBuckets(
      sales,
      buckets,
      (sale) => sale.totalAmount || 0,
      (sale) => new Date(sale.createdAt || new Date()),
    );
    const currentTotal = currentSeries.reduce((sum, value) => sum + value, 0);
    const previousTotal = previousSales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0);

    return {
      labels: buckets.map((bucket) => bucket.label),
      series: [
        {
          name: 'Sales',
          data: currentSeries,
        },
      ],
      comparison: this.buildComparison(currentTotal, previousTotal),
    };
  }

  async getExpenseTrend(filters?: AnalyticsFilters): Promise<TrendResponse> {
    const { start, end } = this.getRange(filters);
    const { previousStart, previousEnd } = this.getPreviousRange(start, end);
    const dateStart = start.toISOString().slice(0, 10);
    const dateEnd = end.toISOString().slice(0, 10);
    const previousDateStart = previousStart.toISOString().slice(0, 10);
    const previousDateEnd = previousEnd.toISOString().slice(0, 10);
    const buckets = this.buildTimeBuckets(start, end, filters?.granularity || 'daily');
    const currentQuery = this.expensesRepository.createQueryBuilder('expense')
      .where('expense.expenseDate >= :start', { start: dateStart })
      .andWhere('expense.expenseDate <= :end', { end: dateEnd })
      .orderBy('expense.expenseDate', 'ASC');
    const previousQuery = this.expensesRepository.createQueryBuilder('expense')
      .where('expense.expenseDate >= :start', { start: previousDateStart })
      .andWhere('expense.expenseDate <= :end', { end: previousDateEnd })
      .orderBy('expense.expenseDate', 'ASC');

    const [expenses, previousExpenses] = await Promise.all([
      currentQuery.getMany(),
      previousQuery.getMany(),
    ]);

    const currentSeries = this.sumByBuckets(
      expenses,
      buckets,
      (expense) => expense.amount || 0,
      (expense) => new Date(`${expense.expenseDate}T00:00:00.000Z`),
    );
    const currentTotal = currentSeries.reduce((sum, value) => sum + value, 0);
    const previousTotal = previousExpenses.reduce((sum, expense) => sum + (expense.amount || 0), 0);

    return {
      labels: buckets.map((bucket) => bucket.label),
      series: [
        {
          name: 'Expenses',
          data: currentSeries,
        },
      ],
      comparison: this.buildComparison(currentTotal, previousTotal),
    };
  }

  async getProfitTrend(filters?: AnalyticsFilters): Promise<TrendResponse> {
    const [salesTrend, expensesTrend] = await Promise.all([
      this.getSalesTrend(filters),
      this.getExpenseTrend(filters),
    ]);

    const currentSeries = salesTrend.series[0].data.map((value, index) =>
      Number((value - (expensesTrend.series[0].data[index] || 0)).toFixed(2)),
    );
    const currentTotal = currentSeries.reduce((sum, value) => sum + value, 0);
    const previousTotal = Number(
      ((salesTrend.comparison.previousTotal || 0) - (expensesTrend.comparison.previousTotal || 0)).toFixed(2),
    );

    return {
      labels: salesTrend.labels,
      series: [
        {
          name: 'Profit',
          data: currentSeries,
        },
      ],
      comparison: this.buildComparison(currentTotal, previousTotal),
    };
  }

  async getInventoryCategoryMix(filters?: AnalyticsFilters) {
    const query = this.productsRepository.createQueryBuilder('product')
      .select('product.category', 'name')
      .addSelect('COUNT(*)', 'y')
      .groupBy('product.category')
      .orderBy('COUNT(*)', 'DESC');

    if (filters?.category) {
      query.where('product.category = :category', { category: filters.category });
    }

    const rows = await query.getRawMany<{ name: string; y: string }>();
    return rows.map((row) => ({ name: row.name, y: Number(row.y) }));
  }

  async getProductMovers(filters?: AnalyticsFilters) {
    const limit = filters?.limit && filters.limit > 0 ? filters.limit : 5;
    const { start, end } = this.getRange(filters);

    const query = this.saleItemsRepository
      .createQueryBuilder('item')
      .leftJoin('item.product', 'product')
      .leftJoin('item.sale', 'sale')
      .select('product.name', 'name')
      .addSelect('SUM(item.quantity)', 'quantitySold')
      .where('sale.createdAt >= :start', { start })
      .andWhere('sale.createdAt <= :end', { end })
      .groupBy('product.id')
      .addGroupBy('product.name');

    if (filters?.category) {
      query.andWhere('product.category = :category', { category: filters.category });
    }

    const rows = await query.getRawMany<{ name: string; quantitySold: string }>();
    const normalized = rows.map((row) => ({
      name: row.name,
      quantitySold: Number(row.quantitySold),
    }));

    return {
      fastMoving: normalized
        .slice()
        .sort((a, b) => b.quantitySold - a.quantitySold)
        .slice(0, limit),
      slowMoving: normalized
        .slice()
        .sort((a, b) => a.quantitySold - b.quantitySold)
        .slice(0, limit),
    };
  }

  async getPurchaseStatusBreakdown(filters?: AnalyticsFilters) {
    const { start, end } = this.getRange(filters);
    const query = this.purchasesRepository
      .createQueryBuilder('purchase')
      .select('purchase.status', 'name')
      .addSelect('COUNT(*)', 'y')
      .where('purchase.createdAt >= :start', { start })
      .andWhere('purchase.createdAt <= :end', { end })
      .groupBy('purchase.status')
      .orderBy('COUNT(*)', 'DESC');

    const rows = await query.getRawMany<{ name: string; y: string }>();
    return rows.map((row) => ({
      name: row.name.replace('_', ' '),
      y: Number(row.y),
    }));
  }
}
