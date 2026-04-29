import {
  Injectable,
  NotFoundException,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import { DataSource, EntityTarget } from 'typeorm';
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

interface BackupManifest {
  version: 1;
  generatedAt: string;
  dbType: string;
  tables: Record<string, Record<string, unknown>[]>;
}

const entitiesInRestoreOrder: EntityTarget<unknown>[] = [
  User,
  Supplier,
  Product,
  Expense,
  PurchaseOrder,
  PurchaseOrderItem,
  Sale,
  SaleItem,
  StockMovement,
  Notification,
];

@Injectable()
export class MaintenanceService implements OnModuleInit {
  private readonly backupsDir =
    process.env.BACKUPS_DIR || join(process.cwd(), 'backups');
  private backupIntervalHandle: NodeJS.Timeout | null = null;

  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit() {
    await this.ensureBackupsDir();
    await this.createAutomaticBackupIfNeeded();
    this.startBackupScheduler();
  }

  onModuleDestroy() {
    if (this.backupIntervalHandle) {
      clearInterval(this.backupIntervalHandle);
      this.backupIntervalHandle = null;
    }
  }

  private async ensureBackupsDir() {
    await fs.mkdir(this.backupsDir, { recursive: true });
  }

  private getBackupFilename(prefix: 'auto' | 'manual' = 'manual') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    return `${prefix}-backup-${timestamp}.json`;
  }

  private getTableName(entity: EntityTarget<unknown>) {
    return this.dataSource.getMetadata(entity).tableName;
  }

  private async buildManifest(): Promise<BackupManifest> {
    const tables: Record<string, Record<string, unknown>[]> = {};

    for (const entity of entitiesInRestoreOrder) {
      const tableName = this.getTableName(entity);
      const rows = await this.dataSource.query(`SELECT * FROM ${tableName}`);
      tables[tableName] = rows as Record<string, unknown>[];
    }

    return {
      version: 1,
      generatedAt: new Date().toISOString(),
      dbType: this.dataSource.options.type,
      tables,
    };
  }

  private async createAutomaticBackupIfNeeded() {
    if (process.env.AUTO_BACKUP_DISABLED === 'true') {
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const backups = await this.listBackups();
    const hasTodayAutoBackup = backups.some((backup) =>
      backup.filename.startsWith('auto-backup-') && backup.createdAt.startsWith(today),
    );

    if (!hasTodayAutoBackup) {
      await this.createBackup('auto');
    }
  }

  private startBackupScheduler() {
    if (process.env.AUTO_BACKUP_DISABLED === 'true') {
      return;
    }

    const intervalHours = Number(process.env.AUTO_BACKUP_INTERVAL_HOURS || '24');
    if (!Number.isFinite(intervalHours) || intervalHours <= 0) {
      return;
    }

    const intervalMs = intervalHours * 60 * 60 * 1000;
    this.backupIntervalHandle = setInterval(() => {
      this.createBackup('auto').catch(() => undefined);
    }, intervalMs);
  }

  async createBackup(prefix: 'auto' | 'manual' = 'manual') {
    await this.ensureBackupsDir();
    const filename = this.getBackupFilename(prefix);
    const filePath = join(this.backupsDir, filename);
    const manifest = await this.buildManifest();

    await fs.writeFile(filePath, JSON.stringify(manifest, null, 2), 'utf8');

    return {
      filename,
      filePath,
      generatedAt: manifest.generatedAt,
      tableCount: Object.keys(manifest.tables).length,
    };
  }

  async listBackups() {
    await this.ensureBackupsDir();
    const files = await fs.readdir(this.backupsDir);
    const backupFiles = files.filter((file) => file.endsWith('.json')).sort().reverse();

    return Promise.all(
      backupFiles.map(async (filename) => {
        const filePath = join(this.backupsDir, filename);
        const stats = await fs.stat(filePath);
        return {
          filename,
          size: stats.size,
          createdAt: stats.birthtime.toISOString(),
        };
      }),
    );
  }

  async readBackup(filename: string) {
    const filePath = join(this.backupsDir, filename);

    try {
      return await fs.readFile(filePath, 'utf8');
    } catch {
      throw new NotFoundException('Backup file not found');
    }
  }

  async restoreBackup(filename: string) {
    const filePath = join(this.backupsDir, filename);
    let content: string;

    try {
      content = await fs.readFile(filePath, 'utf8');
    } catch {
      throw new NotFoundException('Backup file not found');
    }

    const manifest = JSON.parse(content) as BackupManifest;
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      if (this.dataSource.options.type === 'mysql' || this.dataSource.options.type === 'mariadb') {
        await queryRunner.query('SET FOREIGN_KEY_CHECKS = 0');
      }

      const entityTableNames = entitiesInRestoreOrder.map((entity) => this.getTableName(entity));

      for (const tableName of [...entityTableNames].reverse()) {
        await queryRunner.query(`DELETE FROM ${tableName}`);
      }

      for (const tableName of entityTableNames) {
        const rows = manifest.tables[tableName] || [];

        for (const row of rows) {
          const columns = Object.keys(row);
          if (columns.length === 0) {
            continue;
          }

          const placeholders = columns.map(() => '?').join(', ');
          const values = columns.map((column) => row[column]);
          await queryRunner.query(
            `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${placeholders})`,
            values,
          );
        }
      }

      if (this.dataSource.options.type === 'mysql' || this.dataSource.options.type === 'mariadb') {
        await queryRunner.query('SET FOREIGN_KEY_CHECKS = 1');
      }

      await queryRunner.commitTransaction();
      return {
        restored: true,
        filename,
        restoredAt: new Date().toISOString(),
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
