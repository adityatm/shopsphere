import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';

import { AdminOrdersService } from './admin-orders.service';
import { AdminOrdersQueryDto } from './dto/admin-orders-query.dto';
import { JwtAuthGuard } from '../../modules/auth/guards/jwt-auth.guard';
import { AdminUpdateOrderStatusDto } from './dto/admin-update-order-status.dto';
import { AdminCancelOrderDto } from './dto/admin-cancel-order.dto';
import { PermissionsGuard } from '../../modules/auth/guards/permissions.guard';
import { Permissions } from '../../modules/auth/decorators/permissions.decorator';

@Controller('admin/orders')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AdminOrdersController {
  constructor(private readonly adminOrdersService: AdminOrdersService) {}

  @Get()
  @Permissions('order:read')
  findAll(@Query() query: AdminOrdersQueryDto) {
    return this.adminOrdersService.findAll(query);
  }

  @Get(':id')
  @Permissions('order:read')
  findOne(@Param('id') id: string) {
    return this.adminOrdersService.findOne(id);
  }

  @Patch(':id/status')
  @Permissions('order:update')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: AdminUpdateOrderStatusDto,
  ) {
    return this.adminOrdersService.updateStatus(id, dto.status);
  }

  @Patch(':id/cancel')
  @Permissions('order:cancel')
  cancelOrder(@Param('id') id: string, @Body() dto: AdminCancelOrderDto) {
    return this.adminOrdersService.cancelOrder(id, dto.reason);
  }
}
