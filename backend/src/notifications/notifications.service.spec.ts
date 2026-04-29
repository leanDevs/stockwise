import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotificationsService } from './notifications.service';
import { Notification, NotificationSeverity } from './notification.entity';
import { Product } from '../products/product.entity';
import { PurchaseOrder, PurchaseOrderStatus } from '../purchases/purchase-order.entity';
import { Expense } from '../expenses/expense.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { UserRole } from '../users/user.entity';

const createQueryBuilderMock = () => ({
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  getMany: jest.fn(),
  getRawOne: jest.fn(),
});

describe('NotificationsService', () => {
  let service: NotificationsService;
  const productsQueryBuilder = createQueryBuilderMock();
  const expensesQueryBuilder = createQueryBuilderMock();

  const notificationsRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn((value) => value),
    save: jest.fn((value) => Promise.resolve(value)),
  };
  const productsRepository = {
    createQueryBuilder: jest.fn(() => productsQueryBuilder),
    find: jest.fn(),
  };
  const purchasesRepository = {
    find: jest.fn(),
  };
  const expensesRepository = {
    createQueryBuilder: jest.fn(() => expensesQueryBuilder),
  };
  const suppliersRepository = {
    find: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    notificationsRepository.findOne.mockResolvedValue(null);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getRepositoryToken(Notification), useValue: notificationsRepository },
        { provide: getRepositoryToken(Product), useValue: productsRepository },
        { provide: getRepositoryToken(PurchaseOrder), useValue: purchasesRepository },
        { provide: getRepositoryToken(Expense), useValue: expensesRepository },
        { provide: getRepositoryToken(Supplier), useValue: suppliersRepository },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('creates low stock, out of stock, pending purchase, overdue payment, and expense notifications', async () => {
    productsQueryBuilder.getMany.mockResolvedValue([{ id: 1 }]);
    productsRepository.find.mockResolvedValue([{ id: 2 }]);
    purchasesRepository.find.mockResolvedValue([{ id: 3, status: PurchaseOrderStatus.PENDING }]);
    expensesQueryBuilder.getRawOne.mockResolvedValue({ total: 245.5 });
    suppliersRepository.find.mockResolvedValue([
      {
        id: 1,
        isActive: true,
        outstandingBalance: 400,
        paymentTermsDays: 30,
        purchaseOrders: [{ createdAt: '2026-02-15T00:00:00.000Z' }],
      },
    ]);

    await service.syncSystemNotifications();

    expect(notificationsRepository.save).toHaveBeenCalledTimes(5);
    expect(notificationsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'low-stock-summary',
        severity: NotificationSeverity.WARNING,
        targetRole: UserRole.INVENTORY_STAFF,
      }),
    );
    expect(notificationsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'out-of-stock-summary',
        severity: NotificationSeverity.CRITICAL,
      }),
    );
    expect(notificationsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'pending-purchases-summary',
        targetRole: UserRole.ADMIN,
      }),
    );
    expect(notificationsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'overdue-supplier-payments',
        message: expect.stringContaining('1 supplier account(s)'),
      }),
    );
    expect(notificationsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'monthly-expense-summary',
        message: 'Current month expenses total 245.50.',
      }),
    );
  });

  it('filters notifications by role while keeping untargeted items visible', async () => {
    jest.spyOn(service, 'syncSystemNotifications').mockResolvedValue(undefined);
    notificationsRepository.find.mockResolvedValue([
      { id: 1, targetRole: UserRole.ADMIN },
      { id: 2, targetRole: UserRole.INVENTORY_STAFF },
      { id: 3, targetRole: null },
    ]);

    const result = await service.findAll(UserRole.INVENTORY_STAFF);

    expect(result).toEqual([
      { id: 2, targetRole: UserRole.INVENTORY_STAFF },
      { id: 3, targetRole: null },
    ]);
  });
});
