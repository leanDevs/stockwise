import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../users/user.entity';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  private parseFilters(query: Record<string, string | undefined>) {
    return {
      from: query.from,
      to: query.to,
      category: query.category,
      limit: query.limit ? Number(query.limit) : undefined,
    };
  }

  @Get('inventory')
  inventory(@Query() query: Record<string, string | undefined>) {
    return this.reportsService.getInventoryReport(this.parseFilters(query));
  }

  @Get('low-stock')
  lowStock(@Query() query: Record<string, string | undefined>) {
    return this.reportsService.getLowStockReport(this.parseFilters(query));
  }

  @Get('sales')
  sales(@Query() query: Record<string, string | undefined>) {
    return this.reportsService.getSalesReport(this.parseFilters(query));
  }

  @Get('purchases')
  purchases(@Query() query: Record<string, string | undefined>) {
    return this.reportsService.getPurchasesReport(this.parseFilters(query));
  }

  @Get('expenses')
  expenses(@Query() query: Record<string, string | undefined>) {
    return this.reportsService.getExpensesReport(this.parseFilters(query));
  }

  @Get('profit-summary')
  profitSummary(@Query() query: Record<string, string | undefined>) {
    return this.reportsService.getProfitSummary(this.parseFilters(query));
  }

  @Get('fast-moving')
  fastMoving(@Query() query: Record<string, string | undefined>) {
    return this.reportsService.getMovementReport('fast', this.parseFilters(query));
  }

  @Get('slow-moving')
  slowMoving(@Query() query: Record<string, string | undefined>) {
    return this.reportsService.getMovementReport('slow', this.parseFilters(query));
  }
}
