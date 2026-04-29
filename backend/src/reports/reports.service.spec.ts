import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ReportsService } from './reports.service';
import { Product } from '../products/product.entity';
import { Sale } from '../sales/sale.entity';
import { SaleItem } from '../sales/sale-item.entity';
import { PurchaseOrder } from '../purchases/purchase-order.entity';
import { Expense } from '../expenses/expense.entity';

const createQueryBuilderMock = () => ({
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  leftJoin: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  addSelect: jest.fn().mockReturnThis(),
  groupBy: jest.fn().mockReturnThis(),
  addGroupBy: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  getMany: jest.fn(),
  getRawMany: jest.fn(),
});

describe('ReportsService', () => {
  let service: ReportsService;
  const productsQueryBuilder = createQueryBuilderMock();
  const salesQueryBuilder = createQueryBuilderMock();
  const purchasesQueryBuilder = createQueryBuilderMock();
  const expensesQueryBuilder = createQueryBuilderMock();
  const movementQueryBuilder = createQueryBuilderMock();

  const productsRepository = {
    createQueryBuilder: jest.fn(() => productsQueryBuilder),
  };
  const salesRepository = {
    createQueryBuilder: jest.fn(() => salesQueryBuilder),
  };
  const saleItemsRepository = {
    createQueryBuilder: jest.fn(() => movementQueryBuilder),
  };
  const purchasesRepository = {
    createQueryBuilder: jest.fn(() => purchasesQueryBuilder),
  };
  const expensesRepository = {
    createQueryBuilder: jest.fn(() => expensesQueryBuilder),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: getRepositoryToken(Product), useValue: productsRepository },
        { provide: getRepositoryToken(Sale), useValue: salesRepository },
        { provide: getRepositoryToken(SaleItem), useValue: saleItemsRepository },
        { provide: getRepositoryToken(PurchaseOrder), useValue: purchasesRepository },
        { provide: getRepositoryToken(Expense), useValue: expensesRepository },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  it('applies category filtering in inventory reports and computes totals', async () => {
    productsQueryBuilder.getMany.mockResolvedValue([
      { id: 1, name: 'Hammer', quantity: 2, costPrice: 10 },
      { id: 2, name: 'Saw', quantity: 3, costPrice: 5.5 },
    ]);

    const result = await service.getInventoryReport({ category: 'Tools' });

    expect(productsQueryBuilder.where).toHaveBeenCalledWith('product.category = :category', {
      category: 'Tools',
    });
    expect(result).toEqual({
      totalProducts: 2,
      totalUnits: 5,
      inventoryValue: 36.5,
      products: [
        { id: 1, name: 'Hammer', quantity: 2, costPrice: 10 },
        { id: 2, name: 'Saw', quantity: 3, costPrice: 5.5 },
      ],
    });
  });

  it('uses report summaries to compute profit summary', async () => {
    jest.spyOn(service, 'getSalesReport').mockResolvedValue({
      totalSales: 350.75,
      totalTransactions: 2,
      sales: [],
    });
    jest.spyOn(service, 'getExpensesReport').mockResolvedValue({
      totalExpenses: 125.25,
      totalEntries: 2,
      expenses: [],
    });

    const result = await service.getProfitSummary({ from: '2026-04-01', to: '2026-04-30' });

    expect(service.getSalesReport).toHaveBeenCalledWith({
      from: '2026-04-01',
      to: '2026-04-30',
    });
    expect(service.getExpensesReport).toHaveBeenCalledWith({
      from: '2026-04-01',
      to: '2026-04-30',
    });
    expect(result).toEqual({
      totalSales: 350.75,
      totalExpenses: 125.25,
      profit: 225.5,
    });
  });

  it('applies filters and converts movement report totals to numbers', async () => {
    movementQueryBuilder.getRawMany.mockResolvedValue([
      { productId: 1, name: 'Hammer', quantitySold: '7' },
      { productId: 2, name: 'Saw', quantitySold: '4' },
    ]);

    const result = await service.getMovementReport('fast', {
      from: '2026-04-01',
      to: '2026-04-30',
      category: 'Tools',
      limit: 10,
    });

    expect(movementQueryBuilder.andWhere).toHaveBeenNthCalledWith(1, 'sale.createdAt >= :from', {
      from: new Date('2026-04-01T00:00:00.000Z'),
    });
    expect(movementQueryBuilder.andWhere).toHaveBeenNthCalledWith(2, 'sale.createdAt < :to', {
      to: new Date('2026-05-01T00:00:00.000Z'),
    });
    expect(movementQueryBuilder.andWhere).toHaveBeenNthCalledWith(3, 'product.category = :category', {
      category: 'Tools',
    });
    expect(movementQueryBuilder.limit).toHaveBeenCalledWith(10);
    expect(result).toEqual([
      { productId: 1, name: 'Hammer', quantitySold: 7 },
      { productId: 2, name: 'Saw', quantitySold: 4 },
    ]);
  });
});
