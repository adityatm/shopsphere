import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus } from '@prisma/client';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Find user's cart
      const cart = await tx.cart.findUnique({
        where: {
          userId,
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });

      if (!cart) {
        throw new NotFoundException('Cart not found');
      }

      if (cart.items.length === 0) {
        throw new BadRequestException('Cart is empty');
      }

      // 2. Validate shipping address
      const address = await tx.address.findFirst({
        where: {
          id: dto.addressId,
          userId,
        },
      });

      if (!address) {
        throw new NotFoundException('Shipping address not found');
      }

      // 3. Validate inventory
      for (const item of cart.items) {
        const inventory = await tx.inventory.findUnique({
          where: {
            productId: item.productId,
          },
        });

        if (!inventory) {
          throw new BadRequestException(
            `Inventory not found for ${item.product.name}`,
          );
        }

        const availableStock = inventory.quantity - inventory.reservedQuantity;

        if (availableStock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${item.product.name}`,
          );
        }
      }

      // 4. Calculate subtotal
      const subtotal = cart.items.reduce((sum, item) => {
        return sum + Number(item.price) * item.quantity;
      }, 0);

      // 5. Shipping
      const shippingAmount = subtotal >= 1000 ? 0 : 100;

      // 6. Tax
      const taxAmount = subtotal * 0.18;

      // 7. Discount
      const discountAmount = 0;

      // 8. Total
      const totalAmount =
        subtotal + shippingAmount + taxAmount - discountAmount;

      // 9. Create order
      const order = await tx.order.create({
        data: {
          userId,
          status: 'PENDING',
          subtotal,
          shippingAmount,
          taxAmount,
          discountAmount,
          totalAmount,

          shippingAddress: {
            create: {
              firstName: address.firstName,
              lastName: address.lastName,
              phone: address.phone,
              addressLine1: address.addressLine1,
              addressLine2: address.addressLine2,
              city: address.city,
              state: address.state,
              postalCode: address.postalCode,
              country: address.country,
            },
          },

          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              productName: item.product.name,
              sku: item.product.sku,
              price: item.price,
              quantity: item.quantity,
              total: Number(item.price) * item.quantity,
            })),
          },
        },

        include: {
          shippingAddress: true,
          items: {
            include: {
              product: true,
            },
          },
        },
      });

      // 10. Reserve inventory
      for (const item of cart.items) {
        const inventory = await tx.inventory.findUnique({
          where: {
            productId: item.productId,
          },
        });

        if (!inventory) {
          throw new BadRequestException(
            `Inventory not found for ${item.product.name}`,
          );
        }

        await tx.inventory.update({
          where: {
            id: inventory.id,
          },
          data: {
            reservedQuantity: {
              increment: item.quantity,
            },
          },
        });

        await tx.inventoryMovement.create({
          data: {
            inventoryId: inventory.id,
            type: 'RESERVE',
            quantity: item.quantity,
            note: `Order ${order.id}`,
          },
        });
      }

      // 11. Clear cart
      await tx.cartItem.deleteMany({
        where: {
          cartId: cart.id,
        },
      });

      return order;
    });
  }

  async findAll(userId: string) {
    return this.prisma.order.findMany({
      where: {
        userId,
      },
      include: {
        shippingAddress: true,
        items: {
          include: {
            product: {
              include: {
                images: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(userId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        shippingAddress: true,
        items: {
          include: {
            product: {
              include: {
                images: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async cancel(userId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          id,
          userId,
        },
        include: {
          items: true,
        },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (
        order.status === 'SHIPPED' ||
        order.status === 'DELIVERED' ||
        order.status === 'CANCELLED'
      ) {
        throw new BadRequestException(
          `Order cannot be cancelled in ${order.status} status`,
        );
      }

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

        // PENDING → CANCELLED
        // Only release reservation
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
              note: `Order ${order.id} cancelled`,
            },
          });
        }

        // CONFIRMED / PROCESSING → CANCELLED
        // Stock was already deducted, so restore it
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
              note: `Order ${order.id} cancelled - stock restored`,
            },
          });
        }
      }

      return tx.order.update({
        where: {
          id: order.id,
        },
        data: {
          status: 'CANCELLED',
        },
        include: {
          shippingAddress: true,
          items: {
            include: {
              product: true,
            },
          },
        },
      });
    });
  }

  // Update order status
  async updateStatus(userId: string, id: string, status: OrderStatus) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          id,
          userId,
        },
        include: {
          items: true,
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

      if (order.status === 'CANCELLED') {
        throw new BadRequestException(
          'Cancelled order status cannot be changed',
        );
      }

      if (order.status === 'DELIVERED') {
        throw new BadRequestException(
          'Delivered order status cannot be changed',
        );
      }

      // Confirm order → deduct stock
      if (status === 'CONFIRMED' && order.status === 'PENDING') {
        for (const item of order.items) {
          const inventory = await tx.inventory.findUnique({
            where: {
              productId: item.productId,
            },
          });

          if (!inventory) {
            throw new NotFoundException(
              `Inventory not found for product ${item.productName}`,
            );
          }

          if (inventory.reservedQuantity < item.quantity) {
            throw new BadRequestException(
              `Reserved stock is insufficient for ${item.productName}`,
            );
          }

          if (inventory.quantity < item.quantity) {
            throw new BadRequestException(
              `Stock is insufficient for ${item.productName}`,
            );
          }

          await tx.inventory.update({
            where: {
              id: inventory.id,
            },
            data: {
              quantity: {
                decrement: item.quantity,
              },
              reservedQuantity: {
                decrement: item.quantity,
              },
            },
          });

          await tx.inventoryMovement.create({
            data: {
              inventoryId: inventory.id,
              type: 'OUT',
              quantity: item.quantity,
              note: `Order ${order.id} confirmed`,
            },
          });
        }
      }

      return tx.order.update({
        where: {
          id: order.id,
        },
        data: {
          status,
        },
        include: {
          shippingAddress: true,
          items: {
            include: {
              product: true,
            },
          },
        },
      });
    });
  }
}
