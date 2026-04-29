import {
  Controller,
  Get,
  Param,
  Post,
  Res,
  UseGuards,
  Body,
  StreamableFile,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../users/user.entity';
import { MaintenanceService } from './maintenance.service';

@Controller('maintenance')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Get('backups')
  listBackups() {
    return this.maintenanceService.listBackups();
  }

  @Post('backup')
  createBackup() {
    return this.maintenanceService.createBackup('manual');
  }

  @Get('backups/:filename')
  async downloadBackup(
    @Param('filename') filename: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const content = await this.maintenanceService.readBackup(filename);
    response.set({
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    return new StreamableFile(Buffer.from(content));
  }

  @Post('restore')
  restoreBackup(@Body() body: { filename: string }) {
    return this.maintenanceService.restoreBackup(body.filename);
  }
}
