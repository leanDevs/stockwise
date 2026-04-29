import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../users/user.entity';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.CASHIER, UserRole.INVENTORY_STAFF)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  private parseFilters(query: Record<string, string | undefined>) {
    return {
      from: query.from,
      to: query.to,
      category: query.category,
      limit: query.limit ? Number(query.limit) : undefined,
      granularity:
        query.granularity === 'weekly' || query.granularity === 'monthly'
          ? query.granularity
          : 'daily',
    } as const;
  }

  @Get('sales-trend')
  salesTrend(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.getSalesTrend(this.parseFilters(query));
  }

  @Get('expense-trend')
  expenseTrend(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.getExpenseTrend(this.parseFilters(query));
  }

  @Get('profit-trend')
  profitTrend(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.getProfitTrend(this.parseFilters(query));
  }

  @Get('inventory-category-mix')
  inventoryCategoryMix(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.getInventoryCategoryMix(this.parseFilters(query));
  }

  @Get('product-movers')
  productMovers(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.getProductMovers(this.parseFilters(query));
  }

  @Get('purchase-status-breakdown')
  purchaseStatusBreakdown(@Query() query: Record<string, string | undefined>) {
    return this.analyticsService.getPurchaseStatusBreakdown(this.parseFilters(query));
  }
}
