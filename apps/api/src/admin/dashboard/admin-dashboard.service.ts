import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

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

      recentOrders,
      recentUsers,
      lowStockInventories,

      salesOrders,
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

      // Recent Orders
      this.prisma.order.findMany({
        orderBy: {
          createdAt: 'desc',
        },
        take: 5,
        select: {
          id: true,
          status: true,
          totalAmount: true,
          createdAt: true,

          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      }),

      // Recent Users
      this.prisma.user.findMany({
        orderBy: {
          createdAt: 'desc',
        },
        take: 5,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          isActive: true,
          createdAt: true,
        },
      }),

      // Low Stock Products
      this.prisma.inventory.findMany({
        select: {
          id: true,
          quantity: true,
          reservedQuantity: true,
          lowStockThreshold: true,

          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              isActive: true,
              deletedAt: true,
            },
          },
        },
      }),

      this.prisma.order.findMany({
        where: {
          status: {
            not: 'CANCELLED',
          },
          createdAt: {
            gte: startDate,
          },
        },
        select: {
          totalAmount: true,
          createdAt: true,
        },
      }),
    ]);

    // Available stock calculation
    const lowStock = inventories.filter((inventory) => {
      const availableStock = inventory.quantity - inventory.reservedQuantity;

      return availableStock <= inventory.lowStockThreshold;
    }).length;

    const outOfStock = inventories.filter((inventory) => {
      const availableStock = inventory.quantity - inventory.reservedQuantity;

      return availableStock <= 0;
    }).length;

    // Filter and format low-stock products
    const lowStockProducts = lowStockInventories
      .filter((inventory) => {
        const availableStock = inventory.quantity - inventory.reservedQuantity;

        return (
          inventory.product.isActive &&
          inventory.product.deletedAt === null &&
          availableStock <= inventory.lowStockThreshold
        );
      })
      .map((inventory) => ({
        inventoryId: inventory.id,
        productId: inventory.product.id,
        name: inventory.product.name,
        sku: inventory.product.sku,
        quantity: inventory.quantity,
        reservedQuantity: inventory.reservedQuantity,
        availableStock: inventory.quantity - inventory.reservedQuantity,
        lowStockThreshold: inventory.lowStockThreshold,
      }))
      .sort((a, b) => a.availableStock - b.availableStock);

    const salesChart: {
      date: string;
      sales: string;
      orders: number;
    }[] = [];

    const IST_TIMEZONE = 'Asia/Kolkata';

    const getISTDateKey = (date: Date) => {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: IST_TIMEZONE,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(date);
    };

    const todayISTKey = getISTDateKey(new Date());

    const [year, month, day] = todayISTKey.split('-').map(Number);

    for (let i = 6; i >= 0; i--) {
      const chartDate = new Date(Date.UTC(year, month - 1, day - i));

      const dateKey = chartDate.toISOString().split('T')[0];

      const dayOrders = salesOrders.filter((order) => {
        return getISTDateKey(order.createdAt) === dateKey;
      });

      const sales = dayOrders.reduce((total, order) => {
        return total + Number(order.totalAmount);
      }, 0);

      salesChart.push({
        date: dateKey,
        sales: sales.toFixed(2),
        orders: dayOrders.length,
      });
    }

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

      recentOrders,

      recentUsers,

      lowStockProducts,

      salesChart,
    };
  }
}
