import {
  Body,
  Controller,
  Post,
  Patch,
  Delete,
  Get,
  Query,
  Param,
  UseGuards,
} from '@nestjs/common';

import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { GetCategoriesDto } from './dto/get-categories.dto';

import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../modules/auth/guards/permissions.guard';
import { Permissions } from '../modules/auth/decorators/permissions.decorator';

@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  // Public - customers can browse categories
  @Get()
  findAll(@Query() query: GetCategoriesDto) {
    return this.categoryService.findAll(query);
  }

  // Public - customers can view category
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.categoryService.findOne(id);
  }

  // Admin/Staff
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('category:create')
  @Post()
  create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoryService.create(createCategoryDto);
  }

  // Admin/Staff
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('category:update')
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoryService.update(id, updateCategoryDto);
  }

  // Admin/Staff
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('category:delete')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.categoryService.remove(id);
  }

  // Admin/Staff
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('category:update')
  @Patch(':id/restore')
  restore(@Param('id') id: string) {
    return this.categoryService.restore(id);
  }
}
