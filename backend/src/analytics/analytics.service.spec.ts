import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AnalyticsService } from './analytics.service';
import { Sale } from '../sales/sale.entity';
import { Expense } from '../expenses/expense.entity';
import { Product } from '../products/product.entity';
import { PurchaseOrder } from '../purchases/purchase-order.entity';
import { SaleItem } from '../sales/sale-item.entity';

const createQueryBuilderMock = () => ({
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  leftJoin: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  addSelect: jest.fn().mockReturnThis(),
  groupBy: jest.fn().mockReturnThis(),
  addGroupBy: jest.fn().mockReturnThis(),
  getMany: jest.fn(),
  getRawMany: jest.fn(),
});

describe('AnalyticsService', () => {
  let service: AnalyticsService;

  const salesRepository = {
    find: jest.fn(),
  };
  const expenseQueryCurrent = createQueryBuilderMock();
  const expenseQueryPrevious = createQueryBuilderMock();
  const expensesRepository = {
    createQueryBuilder: jest
      .fn()
      .mockImplementationOnce(() => expenseQueryCurrent)
      .mockImplementationOnce(() => expenseQueryPrevious),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    expensesRepository.createQueryBuilder
      .mockImplementationOnce(() => expenseQueryCurrent)
      .mockImplementationOnce(() => expenseQueryPrevious);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        { provide: getRepositoryToken(Sale), useValue: salesRepository },
        { provide: getRepositoryToken(Expense), useValue: expensesRepository },
        { provide: getRepositoryToken(Product), useValue: {} },
        { provide: getRepositoryToken(PurchaseOrder), useValue: {} },
        { provide: getRepositoryToken(SaleItem), useValue: {} },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
  });

  it('returns comparison totals for sales trend', async () => {
    salesRepository.find
      .mockResolvedValueOnce([
        { createdAt: '2026-04-10T00:00:00.000Z', totalAmount: 100 },
        { createdAt: '2026-04-11T00:00:00.000Z', totalAmount: 50 },
      ])
      .mockResolvedValueOnce([
        { createdAt: '2026-04-08T00:00:00.000Z', totalAmount: 80 },
      ]);

    const result = await service.getSalesTrend({
      from: '2026-04-10',
      to: '2026-04-11',
      granularity: 'daily',
    });

    expect(result.comparison).toEqual({
      currentTotal: 150,
      previousTotal: 80,
      delta: 70,
      deltaPercent: 87.5,
    });
  });

  it('returns comparison totals for expense trend', async () => {
    expenseQueryCurrent.getMany.mockResolvedValue([
      { expenseDate: '2026-04-10', amount: 40 },
      { expenseDate: '2026-04-11', amount: 20 },
    ]);
    expenseQueryPrevious.getMany.mockResolvedValue([
      { expenseDate: '2026-04-08', amount: 30 },
    ]);

    const result = await service.getExpenseTrend({
      from: '2026-04-10',
      to: '2026-04-11',
      granularity: 'daily',
    });

    expect(result.comparison).toEqual({
      currentTotal: 60,
      previousTotal: 30,
      delta: 30,
      deltaPercent: 100,
    });
  });
});
