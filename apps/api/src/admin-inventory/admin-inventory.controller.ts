import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { AdminInventoryService } from './admin-inventory.service';
import { AdminInventoryQueryDto } from './dto/admin-inventory-query.dto';

import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../modules/auth/guards/permissions.guard';
import { Permissions } from '../modules/auth/decorators/permissions.decorator';

import { AdjustStockDto } from '../inventory/dto/adjust-stock.dto';

@Controller('admin/inventory')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AdminInventoryController {
  constructor(private readonly adminInventoryService: AdminInventoryService) {}

  @Get()
  @Permissions('inventory:read')
  findAll(@Query() query: AdminInventoryQueryDto) {
    return this.adminInventoryService.findAll(query);
  }

  @Get('low-stock')
  @Permissions('inventory:read')
  getLowStock() {
    return this.adminInventoryService.getLowStock();
  }

  @Get(':productId')
  @Permissions('inventory:read')
  findOne(@Param('productId') productId: string) {
    return this.adminInventoryService.findOne(productId);
  }

  @Get(':productId/movements')
  @Permissions('inventory:read')
  getMovements(@Param('productId') productId: string) {
    return this.adminInventoryService.getMovements(productId);
  }

  @Post(':productId/stock/increase')
  @Permissions('inventory:update')
  increaseStock(
    @Param('productId') productId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.adminInventoryService.increaseStock(productId, dto);
  }

  @Post(':productId/stock/decrease')
  @Permissions('inventory:update')
  decreaseStock(
    @Param('productId') productId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.adminInventoryService.decreaseStock(productId, dto);
  }
}
