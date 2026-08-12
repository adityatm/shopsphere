import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import slugify from 'slugify';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Prisma } from '@prisma/client';
import { ProductQueryDto } from './dto/product-query.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // Create a new product with the provided data
  async create(dto: CreateProductDto) {
    const slug = slugify(dto.slug ?? dto.name, {
      lower: true,
      strict: true,
    });

    const existingProduct = await this.prisma.product.findUnique({
      where: { slug },
    });

    if (existingProduct) {
      throw new ConflictException('Product slug already exists');
    }

    const existingSku = await this.prisma.product.findUnique({
      where: { sku: dto.sku },
    });

    if (existingSku) {
      throw new ConflictException('Product SKU already exists');
    }

    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description,
          sku: dto.sku,
          price: new Prisma.Decimal(dto.price),
          salePrice:
            dto.salePrice !== undefined
              ? new Prisma.Decimal(dto.salePrice)
              : null,
          featured: dto.featured ?? false,
          isActive: dto.isActive ?? true,
          category: {
            connect: {
              id: dto.categoryId,
            },
          },
        },
        include: {
          category: true,
          inventory: true,
        },
      });

      await tx.inventory.create({
        data: {
          productId: product.id,
          quantity: 0,
          reservedQuantity: 0,
          lowStockThreshold: 5,
        },
      });

      return product;
    });
  }

  // Retrieve a list of products based on the provided query parameters
  async findAll(query: ProductQueryDto) {
    const {
      page,
      limit,
      search,
      categoryId,
      featured,
      isActive,
      minPrice,
      maxPrice,
      sort,
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } },
          { sku: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(categoryId && {
        categoryId,
      }),
      ...(featured !== undefined && {
        featured,
      }),
      ...(isActive !== undefined && {
        isActive,
      }),
      ...((minPrice !== undefined || maxPrice !== undefined) && {
        price: {
          ...(minPrice !== undefined && { gte: new Prisma.Decimal(minPrice) }),
          ...(maxPrice !== undefined && { lte: new Prisma.Decimal(maxPrice) }),
        },
      }),
    };

    let orderBy: Prisma.ProductOrderByWithRelationInput;
    switch (sort) {
      case 'price_asc':
        orderBy = { price: 'asc' };
        break;

      case 'price_desc':
        orderBy = { price: 'desc' };
        break;

      case 'name_asc':
        orderBy = { name: 'asc' };
        break;

      case 'name_desc':
        orderBy = { name: 'desc' };
        break;

      case 'oldest':
        orderBy = { createdAt: 'asc' };
        break;

      default:
        orderBy = { createdAt: 'desc' };
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        include: {
          category: true,
          images: {
            where: {
              isPrimary: true,
            },
            take: 1,
          },
        },
        orderBy,
      }),

      this.prisma.product.count({
        where,
      }),
    ]);

    return {
      data: products.map((product) => ({
        ...product,
        primaryImage: product.images[0] ?? null,
        images: undefined,
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Retrieve a single product by its ID, including its category information
  async findOne(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

        images: {
          orderBy: {
            isPrimary: 'desc',
          },
          select: {
            id: true,
            url: true,
            alt: true,
            isPrimary: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  // Update an existing product with the provided data, including optional category change
  async update(id: string, dto: UpdateProductDto) {
    const { categoryId, ...data } = dto;
    // Check product exists

    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Validate category if categoryId is provided

    if (categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: categoryId },
      });

      if (!category) {
        throw new NotFoundException('Category not found');
      }
    }
    return this.prisma.product.update({
      where: { id },
      data: {
        ...data,
        ...(categoryId && {
          category: {
            connect: {
              id: categoryId,
            },
          },
        }),
      },
      include: {
        category: true,
      },
    });
  }

  // Soft delete a product by setting its deletedAt timestamp, effectively marking it as deleted without removing it from the database
  async remove(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.prisma.product.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }
}
