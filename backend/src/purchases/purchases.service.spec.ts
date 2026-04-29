import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PurchasesService } from './purchases.service';
import { PurchaseOrder, PurchaseOrderStatus } from './purchase-order.entity';
import { PurchaseOrderItem } from './purchase-order-item.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { Product } from '../products/product.entity';
import { StockMovement, StockMovementType } from '../products/stock-movement.entity';

describe('PurchasesService', () => {
  let service: PurchasesService;

  const purchasesRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => value),
  };
  const purchaseItemsRepository = {
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => value),
  };
  const suppliersRepository = {
    findOne: jest.fn(),
    save: jest.fn(async (value) => value),
  };
  const productsRepository = {
    findBy: jest.fn(),
    save: jest.fn(async (value) => value),
  };
  const stockMovementsRepository = {
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => value),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PurchasesService,
        { provide: getRepositoryToken(PurchaseOrder), useValue: purchasesRepository },
        { provide: getRepositoryToken(PurchaseOrderItem), useValue: purchaseItemsRepository },
        { provide: getRepositoryToken(Supplier), useValue: suppliersRepository },
        { provide: getRepositoryToken(Product), useValue: productsRepository },
        { provide: getRepositoryToken(StockMovement), useValue: stockMovementsRepository },
      ],
    }).compile();

    service = module.get<PurchasesService>(PurchasesService);
  });

  it('creates a purchase order and updates supplier outstanding balance', async () => {
    const supplier = { id: 7, outstandingBalance: 100 };
    const product = { id: 3, name: 'Hammer' };
    suppliersRepository.findOne.mockResolvedValue(supplier);
    productsRepository.findBy.mockResolvedValue([product]);

    const result = await service.create({
      supplierId: 7,
      notes: 'Restock tools',
      expectedDate: '2026-04-30',
      items: [{ productId: 3, quantity: 4, unitCost: 12.5 }],
    });

    expect(purchaseItemsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 3,
        orderedQuantity: 4,
        receivedQuantity: 0,
        unitCost: 12.5,
        subtotal: 50,
      }),
    );
    expect(suppliersRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        outstandingBalance: 150,
      }),
    );
    expect(purchasesRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        supplierId: 7,
        totalAmount: 50,
        status: PurchaseOrderStatus.PENDING,
      }),
    );
    expect(result.totalAmount).toBe(50);
  });

  it('receives a purchase order, increases stock, records movement, and marks the order received', async () => {
    const product = { id: 9, name: 'Drill', quantity: 10 };
    const purchaseOrder = {
      id: 4,
      status: PurchaseOrderStatus.PENDING,
      receivedAt: null,
      items: [
        {
          id: 20,
          product,
          productId: 9,
          orderedQuantity: 5,
          receivedQuantity: 0,
          unitCost: 15,
          subtotal: 75,
        },
      ],
    };
    purchasesRepository.findOne.mockResolvedValue(purchaseOrder);

    const result = await service.receiveOrder(4);

    expect(product.quantity).toBe(15);
    expect(stockMovementsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 9,
        type: StockMovementType.PURCHASE,
        quantityChange: 5,
        reason: 'Purchase order #4',
      }),
    );
    expect(productsRepository.save).toHaveBeenCalledWith([product]);
    expect(purchaseItemsRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          receivedQuantity: 5,
        }),
      ]),
    );
    expect(result.status).toBe(PurchaseOrderStatus.RECEIVED);
    expect(result.receivedAt).toBeInstanceOf(Date);
  });
});
