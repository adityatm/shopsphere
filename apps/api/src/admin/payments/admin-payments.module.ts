import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AdminPaymentsController } from './admin-payments.controller';
import { AdminPaymentsService } from './admin-payments.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { RazorpayModule } from '../../integrations/razorpay/razorpay.module';

@Module({
  imports: [PrismaModule, RazorpayModule],
  controllers: [AdminPaymentsController],
  providers: [AdminPaymentsService, PrismaService],
})
export class AdminPaymentsModule {}
