import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalProducts,
      activeProducts,
      featuredProducts,

      totalOrders,
      pendingOrders,
      confirmedOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,

      totalUsers,

      inventories,
      totalRevenue,
      todayRevenue,
    ] = await Promise.all([
      this.prisma.product.count(),

      this.prisma.product.count({
        where: {
          isActive: true,
          deletedAt: null,
        },
      }),

      this.prisma.product.count({
        where: {
          featured: true,
          isActive: true,
          deletedAt: null,
        },
      }),

      this.prisma.order.count(),

      this.prisma.order.count({
        where: { status: 'PENDING' },
      }),

      this.prisma.order.count({
        where: { status: 'CONFIRMED' },
      }),

      this.prisma.order.count({
        where: { status: 'PROCESSING' },
      }),

      this.prisma.order.count({
        where: { status: 'SHIPPED' },
      }),

      this.prisma.order.count({
        where: { status: 'DELIVERED' },
      }),

      this.prisma.order.count({
        where: { status: 'CANCELLED' },
      }),

      this.prisma.user.count(),

      this.prisma.inventory.findMany({
        select: {
          quantity: true,
          reservedQuantity: true,
          lowStockThreshold: true,
        },
      }),

      this.prisma.order.aggregate({
        where: {
          status: {
            not: 'CANCELLED',
          },
        },
        _sum: {
          totalAmount: true,
        },
      }),

      this.prisma.order.aggregate({
        where: {
          status: {
            not: 'CANCELLED',
          },
          createdAt: {
            gte: today,
          },
        },
        _sum: {
          totalAmount: true,
        },
      }),
    ]);

    const lowStock = inventories.filter((inventory) => {
      const availableStock = inventory.quantity - inventory.reservedQuantity;

      return availableStock <= inventory.lowStockThreshold;
    }).length;

    const outOfStock = inventories.filter((inventory) => {
      const availableStock = inventory.quantity - inventory.reservedQuantity;

      return availableStock <= 0;
    }).length;

    return {
      products: {
        total: totalProducts,
        active: activeProducts,
        featured: featuredProducts,
      },

      orders: {
        total: totalOrders,
        pending: pendingOrders,
        confirmed: confirmedOrders,
        processing: processingOrders,
        shipped: shippedOrders,
        delivered: deliveredOrders,
        cancelled: cancelledOrders,
      },

      revenue: {
        total: totalRevenue._sum.totalAmount ?? 0,
        today: todayRevenue._sum.totalAmount ?? 0,
      },

      inventory: {
        total: inventories.length,
        lowStock,
        outOfStock,
      },

      users: {
        total: totalUsers,
      },
    };
  }
}
