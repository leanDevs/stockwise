import { NestFactory } from '@nestjs/core';
import { DataSource, Repository } from 'typeorm';
import { AppModule } from '../src/app.module';
import { UsersService } from '../src/users/users.service';
import { ProductsService } from '../src/products/products.service';
import { SuppliersService } from '../src/suppliers/suppliers.service';
import { PurchasesService } from '../src/purchases/purchases.service';
import { SalesService } from '../src/sales/sales.service';
import { ExpensesService } from '../src/expenses/expenses.service';
import { Product, ProductCategory } from '../src/products/product.entity';
import { User, UserRole } from '../src/users/user.entity';
import { Supplier } from '../src/suppliers/supplier.entity';
import { PurchaseOrder } from '../src/purchases/purchase-order.entity';
import { Sale } from '../src/sales/sale.entity';
import { Expense, ExpenseCategory } from '../src/expenses/expense.entity';
import {
  Notification,
  NotificationSeverity,
} from '../src/notifications/notification.entity';

const TARGET_COUNT = 100;
const categories = Object.values(ProductCategory);
const expenseCategories = Object.values(ExpenseCategory);
const severities = Object.values(NotificationSeverity);
const roles = [UserRole.ADMIN, UserRole.CASHIER, UserRole.INVENTORY_STAFF];

const randomInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const randomFloat = (min: number, max: number) =>
  Number((Math.random() * (max - min) + min).toFixed(2));

const sample = <T>(items: T[]): T => items[randomInt(0, items.length - 1)];

const pad = (value: number) => String(value).padStart(3, '0');

const dateOffset = (daysBack: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysBack);
  return date.toISOString().slice(0, 10);
};

async function ensureCoreUsers(usersService: UsersService) {
  await usersService.ensureUser('admin', 'admin123', {
    fullName: 'Store Administrator',
    role: UserRole.ADMIN,
  });
  await usersService.ensureUser('cashier', 'cashier123', {
    fullName: 'Counter Cashier',
    role: UserRole.CASHIER,
  });
  await usersService.ensureUser('inventory', 'inventory123', {
    fullName: 'Inventory Staff',
    role: UserRole.INVENTORY_STAFF,
  });
}

async function topUpUsers(usersService: UsersService, usersRepository: Repository<User>) {
  const current = await usersRepository.count();
  for (let index = current + 1; index <= TARGET_COUNT; index += 1) {
    const role = roles[index % roles.length];
    await usersService.create({
      username: `demo.user.${pad(index)}`,
      fullName: `Demo User ${pad(index)}`,
      password: 'password123',
      role,
      isActive: index % 9 !== 0,
    });
  }
}

async function topUpSuppliers(
  suppliersService: SuppliersService,
  suppliersRepository: Repository<Supplier>,
) {
  const current = await suppliersRepository.count();
  for (let index = current + 1; index <= TARGET_COUNT; index += 1) {
    await suppliersService.create({
      name: `Supplier ${pad(index)}`,
      contactPerson: `Contact ${pad(index)}`,
      phone: `0917${String(1000000 + index).slice(-7)}`,
      email: `supplier${index}@stockwise.demo`,
      address: `Warehouse ${index}, Manila`,
      paymentTermsDays: [15, 30, 45, 60][index % 4],
      outstandingBalance: randomFloat(500, 25000),
      isActive: index % 11 !== 0,
    });
  }
}

async function topUpProducts(
  productsService: ProductsService,
  productsRepository: Repository<Product>,
) {
  const current = await productsRepository.count();
  for (let index = current + 1; index <= TARGET_COUNT; index += 1) {
    const category = categories[index % categories.length];
    const costPrice = randomFloat(45, 1200);
    const markup = randomFloat(1.18, 1.55);
    await productsService.ensureProduct({
      name: `${category} Item ${pad(index)}`,
      sku: `SKU-${pad(index)}`,
      description: `Demo seeded ${category.toLowerCase()} inventory item ${pad(index)}.`,
      category,
      supplier: `Supplier ${pad(((index - 1) % TARGET_COUNT) + 1)}`,
      costPrice,
      sellingPrice: Number((costPrice * markup).toFixed(2)),
      quantity: randomInt(60, 180),
      reorderLevel: randomInt(10, 35),
    });
  }
}

async function topUpExpenses(
  expensesService: ExpensesService,
  expensesRepository: Repository<Expense>,
) {
  const current = await expensesRepository.count();
  for (let index = current + 1; index <= TARGET_COUNT; index += 1) {
    await expensesService.create({
      category: expenseCategories[index % expenseCategories.length],
      title: `Expense Entry ${pad(index)}`,
      description: `Seeded operational expense ${pad(index)}.`,
      amount: randomFloat(350, 18500),
      expenseDate: dateOffset(index % 90),
    });
  }
}

async function topUpPurchases(
  purchasesService: PurchasesService,
  purchasesRepository: Repository<PurchaseOrder>,
  suppliersRepository: Repository<Supplier>,
  productsRepository: Repository<Product>,
) {
  const current = await purchasesRepository.count();
  const suppliers = await suppliersRepository.find({ order: { id: 'ASC' } });
  const products = await productsRepository.find({ order: { id: 'ASC' } });

  for (let index = current + 1; index <= TARGET_COUNT; index += 1) {
    const supplier = suppliers[(index - 1) % suppliers.length];
    const lineCount = randomInt(1, 3);
    const selectedProducts = products.slice(index % Math.max(products.length - lineCount, 1), (index % Math.max(products.length - lineCount, 1)) + lineCount);
    const items = selectedProducts.map((product, itemIndex) => ({
      productId: product.id,
      quantity: randomInt(5, 20),
      unitCost: Number((product.costPrice * (1 + itemIndex * 0.03)).toFixed(2)),
    }));

    const purchase = await purchasesService.create({
      supplierId: supplier.id,
      expectedDate: dateOffset(-(index % 21)),
      notes: `Seeded purchase order ${pad(index)}.`,
      items,
    });

    if (index % 4 !== 0) {
      await purchasesService.receiveOrder(purchase.id);
    }
  }
}

async function topUpSales(
  salesService: SalesService,
  salesRepository: Repository<Sale>,
  productsRepository: Repository<Product>,
) {
  const current = await salesRepository.count();

  for (let index = current + 1; index <= TARGET_COUNT; index += 1) {
    const products = (await productsRepository.find({
      order: { id: 'ASC' },
      take: 12,
    })).filter((product) => product.quantity > 3);

    const itemCount = Math.min(randomInt(1, 3), products.length);
    const items = products.slice(0, itemCount).map((product) => ({
      productId: product.id,
      quantity: Math.min(randomInt(1, 3), product.quantity),
      price: product.sellingPrice,
    }));

    if (items.length > 0) {
      await salesService.createSale({ items });
    }
  }
}

async function topUpNotifications(notificationsRepository: Repository<Notification>) {
  const current = await notificationsRepository.count();
  for (let index = current + 1; index <= TARGET_COUNT; index += 1) {
    await notificationsRepository.save(
      notificationsRepository.create({
        code: `seeded-notification-${pad(index)}`,
        title: `Seeded Notification ${pad(index)}`,
        message: `Generated demo notification ${pad(index)} for analytics and activity feeds.`,
        severity: severities[index % severities.length],
        targetRole: roles[index % roles.length],
        isRead: index % 5 === 0,
      }),
    );
  }
}

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const dataSource = app.get(DataSource);
  const usersService = app.get(UsersService);
  const productsService = app.get(ProductsService);
  const suppliersService = app.get(SuppliersService);
  const purchasesService = app.get(PurchasesService);
  const salesService = app.get(SalesService);
  const expensesService = app.get(ExpensesService);

  const usersRepository = dataSource.getRepository(User);
  const productsRepository = dataSource.getRepository(Product);
  const suppliersRepository = dataSource.getRepository(Supplier);
  const purchasesRepository = dataSource.getRepository(PurchaseOrder);
  const salesRepository = dataSource.getRepository(Sale);
  const expensesRepository = dataSource.getRepository(Expense);
  const notificationsRepository = dataSource.getRepository(Notification);

  try {
    await ensureCoreUsers(usersService);
    await topUpUsers(usersService, usersRepository);
    await topUpSuppliers(suppliersService, suppliersRepository);
    await topUpProducts(productsService, productsRepository);
    await topUpExpenses(expensesService, expensesRepository);
    await topUpPurchases(
      purchasesService,
      purchasesRepository,
      suppliersRepository,
      productsRepository,
    );
    await topUpSales(salesService, salesRepository, productsRepository);
    await topUpNotifications(notificationsRepository);

    console.log('Seed complete: users, suppliers, products, expenses, purchases, sales, and notifications topped up to at least 100 records each.');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

seed().catch((error) => {
  console.error('Seed script failed:', error);
  process.exit(1);
});
