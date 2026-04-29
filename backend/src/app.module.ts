import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { SalesModule } from './sales/sales.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { PurchasesModule } from './purchases/purchases.module';
import { ExpensesModule } from './expenses/expenses.module';
import { NotificationsModule } from './notifications/notifications.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReportsModule } from './reports/reports.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { AnalyticsModule } from './analytics/analytics.module';

type SupportedDbType = 'mysql' | 'sqlite' | 'postgres' | 'mariadb';

const dbType = (process.env.DB_TYPE as SupportedDbType) || 'mysql';
const projectRoot = join(__dirname, '..');

const databaseConfig =
  dbType === 'sqlite'
    ? {
        type: 'sqlite' as const,
        database: process.env.DB_DATABASE || join(projectRoot, 'database.sqlite'),
      }
    : {
        type: dbType,
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT) || (dbType === 'postgres' ? 5432 : 3306),
        username: process.env.DB_USERNAME || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_DATABASE || 'stockwise',
        charset: 'utf8mb4_unicode_ci',
      };

@Module({
  imports: [
    TypeOrmModule.forRoot({
      ...databaseConfig,
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true, // For development only
      logging: ['error'],
    }),
    UsersModule,
    AuthModule,
    ProductsModule,
    SalesModule,
    SuppliersModule,
    PurchasesModule,
    ExpensesModule,
    NotificationsModule,
    DashboardModule,
    ReportsModule,
    MaintenanceModule,
    AnalyticsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
