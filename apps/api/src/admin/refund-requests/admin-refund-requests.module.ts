import { Module } from '@nestjs/common';

import { AdminRefundRequestsController } from './admin-refund-requests.controller';
import { AdminRefundRequestsService } from './admin-refund-requests.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { RazorpayModule } from '../../integrations/razorpay/razorpay.module';

@Module({
  imports: [PrismaModule, RazorpayModule],
  controllers: [AdminRefundRequestsController],
  providers: [AdminRefundRequestsService],
})
export class AdminRefundRequestsModule {}
