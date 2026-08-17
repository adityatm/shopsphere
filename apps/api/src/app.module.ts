import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { CategoryModule } from './category/category.module';
import { ProductsModule } from './products/products.module';
import { ProductImagesModule } from './product-images/product-images.module';
import { InventoryModule } from './inventory/inventory.module';
import { CartModule } from './cart/cart.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { AddressModule } from './address/address.module';
import { AdminProductsModule } from './admin-products/admin-products.module';
import { AdminInventoryModule } from './admin-inventory/admin-inventory.module';
import { AdminDashboardModule } from './admin/dashboard/admin-dashboard.module';
import { AdminOrdersModule } from './admin/orders/admin-orders.module';
import { AdminUsersModule } from './admin/users/admin-users.module';
import { AdminPaymentsModule } from './admin/payments/admin-payments.module';
import { RefundRequestsModule } from './refund-requests/refund-requests.module';
import { AdminRefundRequestsModule } from './admin/refund-requests/admin-refund-requests.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    UsersModule,
    AuthModule,
    CategoryModule,
    ProductsModule,
    ProductImagesModule,
    InventoryModule,
    CartModule,
    OrdersModule,
    PaymentsModule,
    AddressModule,
    AdminOrdersModule,
    AdminProductsModule,
    AdminInventoryModule,
    AdminDashboardModule,
    AdminUsersModule,
    AdminPaymentsModule,
    RefundRequestsModule,
    AdminRefundRequestsModule,
  ],
})
export class AppModule {}
