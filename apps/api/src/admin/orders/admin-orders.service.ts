import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AdminOrdersQueryDto } from './dto/admin-orders-query.dto';
import { OrderStatus } from '@prisma/client';

@Injectable()
export class AdminOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: AdminOrdersQueryDto) {
    const page = Math.max(query.page ?? 1, 1);
    const limit = Math.min(Math.max(query.limit ?? 10, 1), 100);
    const skip = (page - 1) * limit;

    const where = {
      ...(query.status
        ? {
            status: query.status as any,
          }
        : {}),

      ...(query.search
        ? {
            OR: [
              {
                id: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                user: {
                  email: {
                    contains: query.search,
                    mode: 'insensitive' as const,
                  },
                },
              },
              {
                items: {
                  some: {
                    productName: {
                      contains: query.search,
                      mode: 'insensitive' as const,
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,

        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },

          items: {
            include: {
              product: {
                include: {
                  images: {
                    where: {
                      isPrimary: true,
                    },
                    take: 1,
                  },
                },
              },
            },
          },

          payment: true,
          shippingAddress: true,
        },

        orderBy: {
          createdAt: 'desc',
        },
      }),

      this.prisma.order.count({
        where,
      }),
    ]);

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    return this.prisma.order.findUnique({
      where: {
        id,
      },

      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },

        items: {
          include: {
            product: {
              include: {
                images: true,
              },
            },
          },
        },

        payment: true,
        shippingAddress: true,
      },
    });
  }

  async updateStatus(id: string, status: OrderStatus) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: {
          id,
        },
        include: {
          items: true,
          payment: true,
        },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
        PENDING: ['CONFIRMED', 'CANCELLED'],
        CONFIRMED: ['PROCESSING', 'CANCELLED'],
        PROCESSING: ['SHIPPED', 'CANCELLED'],
        SHIPPED: ['DELIVERED'],
        DELIVERED: [],
        CANCELLED: [],
      };

      if (!allowedTransitions[order.status].includes(status)) {
        throw new BadRequestException(
          `Cannot change order status from ${order.status} to ${status}`,
        );
      }

      // Payment validation before confirming order
      if (status === 'CONFIRMED' && order.status === 'PENDING') {
        const payment = await tx.payment.findUnique({
          where: {
            orderId: order.id,
          },
        });

        if (!payment) {
          throw new BadRequestException(
            'Order cannot be confirmed because payment has not been created',
          );
        }

        if (payment.status !== 'SUCCESS') {
          throw new BadRequestException(
            `Order cannot be confirmed because payment status is ${payment.status}`,
          );
        }
      }

      // Payment based orders:
      // PENDING -> CONFIRMED is normally handled by payment verification.
      if (
        status === 'CONFIRMED' &&
        order.status === 'PENDING' &&
        order.payment?.status !== 'SUCCESS'
      ) {
        throw new BadRequestException(
          'Order can only be confirmed after successful payment',
        );
      }

      // CONFIRMED -> PROCESSING
      if (order.status === 'CONFIRMED' && status === 'PROCESSING') {
        return tx.order.update({
          where: {
            id,
          },
          data: {
            status,
          },
          include: {
            items: true,
            payment: true,
            shippingAddress: true,
          },
        });
      }

      // PROCESSING -> SHIPPED
      if (order.status === 'PROCESSING' && status === 'SHIPPED') {
        return tx.order.update({
          where: {
            id,
          },
          data: {
            status,
          },
          include: {
            items: true,
            payment: true,
            shippingAddress: true,
          },
        });
      }

      // SHIPPED -> DELIVERED
      if (order.status === 'SHIPPED' && status === 'DELIVERED') {
        return tx.order.update({
          where: {
            id,
          },
          data: {
            status,
          },
          include: {
            items: true,
            payment: true,
            shippingAddress: true,
          },
        });
      }

      // Cancellation
      if (status === 'CANCELLED') {
        for (const item of order.items) {
          const inventory = await tx.inventory.findUnique({
            where: {
              productId: item.productId,
            },
          });

          if (!inventory) {
            throw new NotFoundException(
              `Inventory not found for ${item.productName}`,
            );
          }

          // PENDING:
          // Stock is reserved but not deducted.
          if (order.status === 'PENDING') {
            if (inventory.reservedQuantity < item.quantity) {
              throw new BadRequestException(
                `Reserved stock is insufficient for ${item.productName}`,
              );
            }

            await tx.inventory.update({
              where: {
                id: inventory.id,
              },
              data: {
                reservedQuantity: {
                  decrement: item.quantity,
                },
              },
            });

            await tx.inventoryMovement.create({
              data: {
                inventoryId: inventory.id,
                type: 'RELEASE',
                quantity: item.quantity,
                note: `Admin cancelled order ${order.id}`,
              },
            });
          }

          // CONFIRMED / PROCESSING:
          // Stock has already been deducted.
          if (order.status === 'CONFIRMED' || order.status === 'PROCESSING') {
            await tx.inventory.update({
              where: {
                id: inventory.id,
              },
              data: {
                quantity: {
                  increment: item.quantity,
                },
              },
            });

            await tx.inventoryMovement.create({
              data: {
                inventoryId: inventory.id,
                type: 'IN',
                quantity: item.quantity,
                note: `Admin cancelled order ${order.id} - stock restored`,
              },
            });
          }
        }

        return tx.order.update({
          where: {
            id,
          },
          data: {
            status: 'CANCELLED',
          },
          include: {
            items: true,
            payment: true,
            shippingAddress: true,
          },
        });
      }

      throw new BadRequestException(
        `Unsupported status transition ${order.status} → ${status}`,
      );
    });
  }

  async cancelOrder(orderId: string, reason: string) {
    const order = await this.prisma.order.findUnique({
      where: {
        id: orderId,
      },
      include: {
        items: true,
        payment: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (['DELIVERED', 'CANCELLED'].includes(order.status)) {
      throw new BadRequestException(
        `Order cannot be cancelled from ${order.status} status`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Restore inventory
      for (const item of order.items) {
        const inventory = await tx.inventory.findUnique({
          where: {
            productId: item.productId,
          },
        });

        if (!inventory) {
          throw new NotFoundException(
            `Inventory not found for ${item.productName}`,
          );
        }

        await tx.inventory.update({
          where: {
            id: inventory.id,
          },
          data: {
            quantity: {
              increment: item.quantity,
            },
            reservedQuantity: {
              decrement:
                inventory.reservedQuantity >= item.quantity
                  ? item.quantity
                  : inventory.reservedQuantity,
            },
          },
        });

        await tx.inventoryMovement.create({
          data: {
            inventoryId: inventory.id,
            type: 'IN',
            quantity: item.quantity,
            note: `Order ${order.id} cancelled: ${reason}`,
          },
        });
      }

      // 2. Cancel order
      const updatedOrder = await tx.order.update({
        where: {
          id: order.id,
        },
        data: {
          status: 'CANCELLED',
        },
        include: {
          items: true,
          payment: true,
        },
      });

      return {
        message: 'Order cancelled successfully',
        reason,
        order: updatedOrder,
      };
    });
  }
}
