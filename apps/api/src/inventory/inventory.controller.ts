import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { InventoryService } from './inventory.service';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { InventoryMovementQueryDto } from './dto/inventory-movement-query.dto';

import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../modules/auth/guards/permissions.guard';
import { Permissions } from '../modules/auth/decorators/permissions.decorator';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('inventory:update')
  @Post(':productId')
  create(
    @Param('productId') productId: string,
    @Body() dto: CreateInventoryDto,
  ) {
    return this.inventoryService.create(productId, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('inventory:read')
  @Get()
  findAll() {
    return this.inventoryService.findAll();
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('inventory:read')
  @Get(':productId')
  findOne(@Param('productId') productId: string) {
    return this.inventoryService.findOne(productId);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('inventory:update')
  @Patch(':productId')
  update(
    @Param('productId') productId: string,
    @Body() dto: UpdateInventoryDto,
  ) {
    return this.inventoryService.update(productId, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('inventory:update')
  @Delete(':productId')
  remove(@Param('productId') productId: string) {
    return this.inventoryService.remove(productId);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('inventory:update')
  @Post(':productId/stock/increase')
  increaseStock(
    @Param('productId') productId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.increaseStock(productId, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('inventory:update')
  @Post(':productId/stock/decrease')
  decreaseStock(
    @Param('productId') productId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.decreaseStock(productId, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('inventory:update')
  @Post(':productId/stock/reserve')
  reserveStock(
    @Param('productId') productId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.reserveStock(productId, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('inventory:update')
  @Post(':productId/stock/release')
  releaseStock(
    @Param('productId') productId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.releaseStock(productId, dto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('inventory:read')
  @Get(':productId/movements')
  getMovements(
    @Param('productId') productId: string,
    @Query() query: InventoryMovementQueryDto,
  ) {
    return this.inventoryService.getMovements(productId, query);
  }
}
