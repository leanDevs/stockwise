import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { UsersService } from './users/users.service';
import { ProductsService } from './products/products.service';
import { ProductCategory } from './products/product.entity';
import { UserRole } from './users/user.entity';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();

  try {
    const usersService = app.get(UsersService);
    const productsService = app.get(ProductsService);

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

    await productsService.ensureProduct({
      name: 'Cordless Drill',
      sku: 'DRL-001',
      description: '18V cordless drill with two batteries.',
      category: ProductCategory.TOOLS,
      supplier: 'Best Tools Co.',
      costPrice: 45.5,
      sellingPrice: 79.99,
      quantity: 25,
      reorderLevel: 5,
    });

    await productsService.ensureProduct({
      name: 'PVC Pipe 1/2-inch',
      sku: 'PLB-010',
      description: 'Durable PVC pipe for plumbing projects.',
      category: ProductCategory.PLUMBING,
      supplier: 'PipeWorks Ltd.',
      costPrice: 1.2,
      sellingPrice: 2.5,
      quantity: 120,
      reorderLevel: 30,
    });

    await productsService.ensureProduct({
      name: 'LED Work Light',
      sku: 'ELC-007',
      description: 'Portable LED work light with adjustable stand.',
      category: ProductCategory.ELECTRICAL,
      supplier: 'BrightLights Inc.',
      costPrice: 12.0,
      sellingPrice: 19.99,
      quantity: 60,
      reorderLevel: 15,
    });

    console.log('Seed check complete');
  } catch (error) {
    console.error('Auto-seed failed:', error);
  }

  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;
  await app.listen(port);
  console.log(`Backend listening on http://localhost:${port}`);
}
bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
