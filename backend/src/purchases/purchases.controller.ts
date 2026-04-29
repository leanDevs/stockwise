import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { PurchasesService } from './purchases.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('purchases')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.INVENTORY_STAFF)
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Get()
  findAll() {
    return this.purchasesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.purchasesService.findOne(+id);
  }

  @Post()
  create(
    @Body()
    body: {
      supplierId: number;
      notes?: string;
      expectedDate?: string;
      items: Array<{ productId: number; quantity: number; unitCost: number }>;
    },
  ) {
    return this.purchasesService.create(body);
  }

  @Post(':id/receive')
  receive(
    @Param('id') id: string,
    @Body()
    body?: {
      items?: Array<{ itemId: number; quantity: number }>;
    },
  ) {
    return this.purchasesService.receiveOrder(+id, body);
  }
}
