import { Controller, Get, UseGuards } from '@nestjs/common';

import { AdminDashboardService } from './admin-dashboard.service';
import { JwtAuthGuard } from '../../modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../modules/auth/guards/permissions.guard';
import { Permissions } from '../../modules/auth/decorators/permissions.decorator';

@Controller('admin/dashboard')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions('dashboard:read')
export class AdminDashboardController {
  constructor(private readonly dashboardService: AdminDashboardService) {}

  @Get()
  getDashboard() {
    return this.dashboardService.getDashboard();
  }
}
