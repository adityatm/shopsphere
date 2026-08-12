import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { AdminInventoryQueryDto } from './dto/admin-inventory-query.dto';
import { InventoryService } from '../inventory/inventory.service';
import { AdjustStockDto } from '../inventory/dto/adjust-stock.dto';

@Injectable()
export class AdminInventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
  ) {}

  async increaseStock(productId: string, dto: AdjustStockDto) {
    return this.inventoryService.increaseStock(productId, dto);
  }

  async decreaseStock(productId: string, dto: AdjustStockDto) {
    return this.inventoryService.decreaseStock(productId, dto);
  }

  async findAll(query: AdminInventoryQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where = {
      ...(query.search
        ? {
            product: {
              OR: [
                {
                  name: {
                    contains: query.search,
                    mode: 'insensitive' as const,
                  },
                },
                {
                  sku: {
                    contains: query.search,
                    mode: 'insensitive' as const,
                  },
                },
              ],
            },
          }
        : {}),
    };

    const [inventories, total] = await Promise.all([
      this.prisma.inventory.findMany({
        skip,
        take: limit,

        where,

        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              price: true,
              salePrice: true,
              isActive: true,
              images: {
                where: {
                  isPrimary: true,
                },
                take: 1,
              },
            },
          },
        },

        orderBy: {
          updatedAt: 'desc',
        },
      }),

      this.prisma.inventory.count({
        where,
      }),
    ]);

    let data = inventories.map((inventory) => ({
      ...inventory,

      availableStock: inventory.quantity - inventory.reservedQuantity,

      isLowStock:
        inventory.quantity - inventory.reservedQuantity <=
        inventory.lowStockThreshold,
    }));

    // Low-stock filter
    if (query.lowStock === 'true') {
      data = data.filter((inventory) => inventory.isLowStock);
    }

    return {
      data,

      meta: {
        total: query.lowStock === 'true' ? data.length : total,
        page,
        limit,
        totalPages:
          query.lowStock === 'true'
            ? Math.ceil(data.length / limit)
            : Math.ceil(total / limit),
      },
    };
  }

  async findOne(productId: string) {
    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },

      include: {
        product: {
          include: {
            images: true,
            category: true,
          },
        },

        movements: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 50,
        },
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return {
      ...inventory,

      availableStock: inventory.quantity - inventory.reservedQuantity,

      isLowStock:
        inventory.quantity - inventory.reservedQuantity <=
        inventory.lowStockThreshold,
    };
  }

  async getMovements(productId: string) {
    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return this.prisma.inventoryMovement.findMany({
      where: {
        inventoryId: inventory.id,
      },

      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getLowStock() {
    const inventories = await this.prisma.inventory.findMany({
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            isActive: true,
            images: {
              where: {
                isPrimary: true,
              },
              take: 1,
            },
          },
        },
      },

      orderBy: {
        quantity: 'asc',
      },
    });

    return inventories
      .filter(
        (inventory) =>
          inventory.quantity - inventory.reservedQuantity <=
          inventory.lowStockThreshold,
      )
      .map((inventory) => ({
        ...inventory,
        availableStock: inventory.quantity - inventory.reservedQuantity,
        isLowStock: true,
      }));
  }
}
