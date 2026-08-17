import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { InventoryMovementType } from '@prisma/client';
import { InventoryMovementQueryDto } from './dto/inventory-movement-query.dto';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  private formatInventory(inventory: any) {
    const availableQuantity = inventory.quantity - inventory.reservedQuantity;

    return {
      ...inventory,
      availableQuantity,
      isLowStock: availableQuantity <= inventory.lowStockThreshold,
    };
  }
  private async recordMovement(
    inventoryId: string,
    type: InventoryMovementType,
    quantity: number,
    note?: string,
  ) {
    return this.prisma.inventoryMovement.create({
      data: {
        inventoryId,
        type,
        quantity,
        note,
      },
    });
  }

  // Create a new inventory record for a product
  async create(productId: string, dto: CreateInventoryDto) {
    const product = await this.prisma.product.findUnique({
      where: {
        id: productId,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const existingInventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
    });

    if (existingInventory) {
      throw new ConflictException('Inventory already exists for this product');
    }

    const inventory = await this.prisma.inventory.create({
      data: {
        productId,
        quantity: dto.quantity,
        lowStockThreshold: dto.lowStockThreshold,
      },
      include: {
        product: true,
      },
    });
    return this.formatInventory(inventory);
  }

  // Retrieve all inventory records
  async findAll() {
    const inventories = await this.prisma.inventory.findMany({
      include: {
        product: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return inventories.map((inventory) => this.formatInventory(inventory));
  }

  // Retrieve a single inventory record by product ID
  async findOne(productId: string) {
    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
      include: {
        product: true,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return this.formatInventory(inventory);
  }

  // Update an existing inventory record by product ID
  async update(productId: string, dto: UpdateInventoryDto) {
    await this.findOne(productId);

    const inventory = await this.prisma.inventory.update({
      where: {
        productId,
      },
      data: {
        ...(dto.quantity !== undefined && {
          quantity: dto.quantity,
        }),
        ...(dto.lowStockThreshold !== undefined && {
          lowStockThreshold: dto.lowStockThreshold,
        }),
      },
      include: {
        product: true,
      },
    });

    return this.formatInventory(inventory);
  }

  // Delete an inventory record by product ID
  async remove(productId: string) {
    await this.findOne(productId);

    return this.prisma.inventory.delete({
      where: {
        productId,
      },
    });
  }

  // Increase the stock quantity of an inventory record by product ID
  async increaseStock(productId: string, dto: AdjustStockDto) {
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.$executeRaw`
      UPDATE "Inventory"
      SET
        "quantity" = "quantity" + ${dto.quantity},
        "updatedAt" = NOW()
      WHERE
        "productId" = ${productId}
    `;

      if (updated === 0) {
        throw new NotFoundException('Inventory not found');
      }

      const inventory = await tx.inventory.findUnique({
        where: {
          productId,
        },
      });

      if (!inventory) {
        throw new NotFoundException('Inventory not found');
      }

      await tx.inventoryMovement.create({
        data: {
          inventoryId: inventory.id,
          type: InventoryMovementType.IN,
          quantity: dto.quantity,
          note: dto.note,
        },
      });

      return inventory;
    });

    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
      include: {
        product: true,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return this.formatInventory(inventory);
  }

  // Decrease the stock quantity of an inventory record by product ID
  async decreaseStock(productId: string, dto: AdjustStockDto) {
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.$executeRaw`
      UPDATE "Inventory"
      SET
        "quantity" = "quantity" - ${dto.quantity},
        "updatedAt" = NOW()
      WHERE
        "productId" = ${productId}
        AND "quantity" - "reservedQuantity" >= ${dto.quantity}
    `;

      if (updated === 0) {
        const inventory = await tx.inventory.findUnique({
          where: {
            productId,
          },
        });

        if (!inventory) {
          throw new NotFoundException('Inventory not found');
        }

        throw new ConflictException('Insufficient available stock');
      }

      const inventory = await tx.inventory.findUnique({
        where: {
          productId,
        },
      });

      if (!inventory) {
        throw new NotFoundException('Inventory not found');
      }

      await tx.inventoryMovement.create({
        data: {
          inventoryId: inventory.id,
          type: InventoryMovementType.OUT,
          quantity: dto.quantity,
          note: dto.note,
        },
      });

      return inventory;
    });

    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
      include: {
        product: true,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return this.formatInventory(inventory);
  }

  // Reserve stock for a product by product ID
  async reserveStock(productId: string, dto: AdjustStockDto) {
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.$executeRaw`
      UPDATE "Inventory"
      SET
        "reservedQuantity" = "reservedQuantity" + ${dto.quantity},
        "updatedAt" = NOW()
      WHERE
        "productId" = ${productId}
        AND "quantity" - "reservedQuantity" >= ${dto.quantity}
    `;

      if (updated === 0) {
        const inventory = await tx.inventory.findUnique({
          where: {
            productId,
          },
        });

        if (!inventory) {
          throw new NotFoundException('Inventory not found');
        }

        throw new ConflictException('Insufficient available stock');
      }

      const inventory = await tx.inventory.findUnique({
        where: {
          productId,
        },
      });

      if (!inventory) {
        throw new NotFoundException('Inventory not found');
      }

      await tx.inventoryMovement.create({
        data: {
          inventoryId: inventory.id,
          type: InventoryMovementType.RESERVE,
          quantity: dto.quantity,
          note: 'Stock reserved',
        },
      });
    });

    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
      include: {
        product: true,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return this.formatInventory(inventory);
  }

  // Release reserved stock for a product by product ID
  async releaseStock(productId: string, dto: AdjustStockDto) {
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.$executeRaw`
      UPDATE "Inventory"
      SET
        "reservedQuantity" = "reservedQuantity" - ${dto.quantity},
        "updatedAt" = NOW()
      WHERE
        "productId" = ${productId}
        AND "reservedQuantity" >= ${dto.quantity}
    `;

      if (updated === 0) {
        const inventory = await tx.inventory.findUnique({
          where: {
            productId,
          },
        });

        if (!inventory) {
          throw new NotFoundException('Inventory not found');
        }

        throw new ConflictException('Cannot release more than reserved stock');
      }

      const inventory = await tx.inventory.findUnique({
        where: {
          productId,
        },
      });

      if (!inventory) {
        throw new NotFoundException('Inventory not found');
      }

      await tx.inventoryMovement.create({
        data: {
          inventoryId: inventory.id,
          type: InventoryMovementType.RELEASE,
          quantity: dto.quantity,
          note: 'Stock reservation released',
        },
      });
    });

    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
      include: {
        product: true,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return this.formatInventory(inventory);
  }

  // Retrieve all inventory movements for a product by product ID
  async getMovements(productId: string, query: InventoryMovementQueryDto) {
    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const skip = (page - 1) * limit;

    const where = {
      inventoryId: inventory.id,
      ...(query.type && {
        type: query.type,
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.inventoryMovement.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),

      this.prisma.inventoryMovement.count({
        where,
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Confirm reserved stock after successful payment
  async confirmReservedStock(
    productId: string,
    dto: AdjustStockDto,
    note?: string,
  ) {
    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.$executeRaw`
      UPDATE "Inventory"
      SET
        "quantity" = "quantity" - ${dto.quantity},
        "reservedQuantity" = "reservedQuantity" - ${dto.quantity},
        "updatedAt" = NOW()
      WHERE
        "productId" = ${productId}
        AND "reservedQuantity" >= ${dto.quantity}
        AND "quantity" >= ${dto.quantity}
    `;

      if (updated === 0) {
        const inventory = await tx.inventory.findUnique({
          where: {
            productId,
          },
        });

        if (!inventory) {
          throw new NotFoundException('Inventory not found');
        }

        throw new ConflictException('Insufficient reserved stock to confirm');
      }

      const inventory = await tx.inventory.findUnique({
        where: {
          productId,
        },
      });

      if (!inventory) {
        throw new NotFoundException('Inventory not found');
      }

      await tx.inventoryMovement.create({
        data: {
          inventoryId: inventory.id,
          type: InventoryMovementType.OUT,
          quantity: dto.quantity,
          note: note ?? 'Reserved stock confirmed',
        },
      });
    });

    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
      include: {
        product: true,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return this.formatInventory(inventory);
  }
}
