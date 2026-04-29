import { promises as fs } from 'fs';
import { join } from 'path';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { MaintenanceService } from './maintenance.service';
import { User } from '../users/user.entity';
import { Supplier } from '../suppliers/supplier.entity';
import { Product } from '../products/product.entity';
import { Expense } from '../expenses/expense.entity';
import { PurchaseOrder } from '../purchases/purchase-order.entity';
import { PurchaseOrderItem } from '../purchases/purchase-order-item.entity';
import { Sale } from '../sales/sale.entity';
import { SaleItem } from '../sales/sale-item.entity';
import { StockMovement } from '../products/stock-movement.entity';
import { Notification } from '../notifications/notification.entity';

describe('MaintenanceService', () => {
  let service: MaintenanceService;
  const backupsDir = join(process.cwd(), 'tmp-test-backups');

  const metadataMap = new Map<any, { tableName: string }>([
    [User, { tableName: 'user' }],
    [Supplier, { tableName: 'supplier' }],
    [Product, { tableName: 'product' }],
    [Expense, { tableName: 'expense' }],
    [PurchaseOrder, { tableName: 'purchase_order' }],
    [PurchaseOrderItem, { tableName: 'purchase_order_item' }],
    [Sale, { tableName: 'sale' }],
    [SaleItem, { tableName: 'sale_item' }],
    [StockMovement, { tableName: 'stock_movement' }],
    [Notification, { tableName: 'notification' }],
  ]);

  const queryRunner = {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    query: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
  };

  const dataSourceMock = {
    options: { type: 'mysql' },
    getMetadata: jest.fn((entity) => metadataMap.get(entity)),
    query: jest.fn(async (sql: string) => {
      if (sql === 'SELECT * FROM user') {
        return [{ id: 1, username: 'admin' }];
      }
      return [];
    }),
    createQueryRunner: jest.fn(() => queryRunner),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.BACKUPS_DIR = backupsDir;
    process.env.AUTO_BACKUP_DISABLED = 'true';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MaintenanceService,
        {
          provide: DataSource,
          useValue: dataSourceMock,
        },
      ],
    }).compile();

    service = module.get<MaintenanceService>(MaintenanceService);
    await fs.rm(backupsDir, { recursive: true, force: true });
  });

  afterEach(async () => {
    await fs.rm(backupsDir, { recursive: true, force: true });
    delete process.env.BACKUPS_DIR;
    delete process.env.AUTO_BACKUP_DISABLED;
  });

  it('creates and lists backups', async () => {
    const backup = await service.createBackup('manual');
    const backups = await service.listBackups();

    expect(backup.filename).toContain('manual-backup-');
    expect(backups[0].filename).toBe(backup.filename);
  });

  it('reads and restores a backup file', async () => {
    const backup = await service.createBackup('manual');
    const content = await service.readBackup(backup.filename);

    expect(content).toContain('"user"');

    await service.restoreBackup(backup.filename);

    expect(queryRunner.startTransaction).toHaveBeenCalled();
    expect(queryRunner.query).toHaveBeenCalledWith('SET FOREIGN_KEY_CHECKS = 0');
    expect(queryRunner.commitTransaction).toHaveBeenCalled();
  });
});
