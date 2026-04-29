import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SalesService } from './sales.service';
import { Sale } from './sale.entity';
import { SaleItem } from './sale-item.entity';
import { Product } from '../products/product.entity';
import { StockMovement, StockMovementType } from '../products/stock-movement.entity';

describe('SalesService', () => {
  let service: SalesService;

  const transactionManager = {
    save: jest.fn(async (value) => value),
    create: jest.fn((entity, value) =>
      entity === Sale ? { id: 11, ...value } : value,
    ),
  };

  const salesRepository = {
    manager: {
      transaction: jest.fn(async (callback: (manager: typeof transactionManager) => Promise<unknown>) =>
        callback(transactionManager),
      ),
    },
    find: jest.fn(),
  };
  const saleItemRepository = {
    create: jest.fn((value) => value),
  };
  const productsRepository = {
    findBy: jest.fn(),
  };
  const stockMovementRepository = {};

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
        { provide: getRepositoryToken(Sale), useValue: salesRepository },
        { provide: getRepositoryToken(SaleItem), useValue: saleItemRepository },
        { provide: getRepositoryToken(Product), useValue: productsRepository },
        { provide: getRepositoryToken(StockMovement), useValue: stockMovementRepository },
      ],
    }).compile();

    service = module.get<SalesService>(SalesService);
  });

  it('creates a sale, decreases stock, and writes stock movement entries', async () => {
    const product = { id: 2, name: 'Wrench', quantity: 8, sellingPrice: 20 };
    productsRepository.findBy.mockResolvedValue([product]);

    const result = await service.createSale({
      items: [{ productId: 2, quantity: 3, price: 19.5 }],
    });

    expect(product.quantity).toBe(5);
    expect(saleItemRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 2,
        quantity: 3,
        price: 19.5,
        subtotal: 58.5,
      }),
    );
    expect(transactionManager.save).toHaveBeenNthCalledWith(1, [product]);
    expect(transactionManager.create).toHaveBeenCalledWith(
      StockMovement,
      expect.objectContaining({
        productId: 2,
        type: StockMovementType.SALE,
        quantityChange: -3,
        reason: 'Sale #11',
      }),
    );
    expect(result).toEqual(
      expect.objectContaining({
        id: 11,
        totalAmount: 58.5,
      }),
    );
  });

  it('summarizes sales totals for the daily range helper', async () => {
    jest.spyOn(service, 'getSalesBetween').mockResolvedValue([
      { id: 1, totalAmount: 20 } as Sale,
      { id: 2, totalAmount: 35.5 } as Sale,
    ]);

    const result = await service.getDailySales();

    expect(result).toEqual({
      totalAmount: 55.5,
      totalTransactions: 2,
      sales: [
        { id: 1, totalAmount: 20 },
        { id: 2, totalAmount: 35.5 },
      ],
    });
  });
});
