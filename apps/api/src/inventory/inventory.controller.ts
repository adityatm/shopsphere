import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { InventoryService } from './inventory.service';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { InventoryMovementQueryDto } from './dto/inventory-movement-query.dto';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Post(':productId')
  create(
    @Param('productId') productId: string,
    @Body() dto: CreateInventoryDto,
  ) {
    return this.inventoryService.create(productId, dto);
  }

  @Get()
  findAll() {
    return this.inventoryService.findAll();
  }

  @Get(':productId')
  findOne(@Param('productId') productId: string) {
    return this.inventoryService.findOne(productId);
  }

  @Patch(':productId')
  update(
    @Param('productId') productId: string,
    @Body() dto: UpdateInventoryDto,
  ) {
    return this.inventoryService.update(productId, dto);
  }

  @Delete(':productId')
  remove(@Param('productId') productId: string) {
    return this.inventoryService.remove(productId);
  }

  @Post(':productId/stock/increase')
  increaseStock(
    @Param('productId') productId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.increaseStock(productId, dto);
  }

  @Post(':productId/stock/decrease')
  decreaseStock(
    @Param('productId') productId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.decreaseStock(productId, dto);
  }

  @Post(':productId/stock/reserve')
  reserveStock(
    @Param('productId') productId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.reserveStock(productId, dto);
  }

  @Post(':productId/stock/release')
  releaseStock(
    @Param('productId') productId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.releaseStock(productId, dto);
  }

  @Get(':productId/movements')
  getMovements(
    @Param('productId') productId: string,
    @Query() query: InventoryMovementQueryDto,
  ) {
    return this.inventoryService.getMovements(productId, query);
  }
}
