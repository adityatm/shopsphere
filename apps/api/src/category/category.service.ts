import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { GetCategoriesDto } from './dto/get-categories.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  // Create category
  async create(createCategoryDto: CreateCategoryDto) {
    const existingCategory = await this.prisma.category.findUnique({
      where: {
        slug: createCategoryDto.slug,
      },
    });

    if (existingCategory) {
      throw new ConflictException(
        `Category with slug '${createCategoryDto.slug}' already exists`,
      );
    }

    const category = await this.prisma.category.create({
      data: createCategoryDto,
    });

    return category;
  }

  // filter by categories
  async findAll(query: GetCategoriesDto) {
    const { page, limit, search, isActive, sortBy, order } = query;

    const where = {
      ...(search && {
        OR: [
          {
            name: {
              contains: search,
              mode: 'insensitive' as const,
            },
          },
          {
            slug: {
              contains: search,
              mode: 'insensitive' as const,
            },
          },
        ],
      }),

      ...(isActive !== undefined && {
        isActive: isActive === 'true',
      }),
    };

    const [categories, total] = await this.prisma.$transaction([
      this.prisma.category.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: {
          [sortBy]: order,
        },
      }),

      this.prisma.category.count({
        where,
      }),
    ]);

    return {
      data: categories,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // find category
  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: {
        id,
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  // Update Category
  async update(id: string, updateCategoryDto: UpdateCategoryDto) {
    // Check category exists
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Check duplicate slug
    if (updateCategoryDto.slug) {
      const existingCategory = await this.prisma.category.findFirst({
        where: {
          slug: updateCategoryDto.slug,

          NOT: {
            id,
          },
        },
      });

      if (existingCategory) {
        throw new ConflictException(
          `Category with slug '${updateCategoryDto.slug}' already exists`,
        );
      }
    }

    // Update category
    return await this.prisma.category.update({
      where: { id },

      data: updateCategoryDto,
    });
  }

  // Delete Category
  async remove(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return await this.prisma.category.update({
      where: { id },
      data: {
        isActive: false,
      },
    });
  }

  // Restor Category
  async restore(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return await this.prisma.category.update({
      where: { id },
      data: {
        isActive: true,
      },
    });
  }
}
