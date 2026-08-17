import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { AdminPaymentsController } from './admin-payments.controller';
import { AdminPaymentsService } from './admin-payments.service';

@Module({
  controllers: [AdminPaymentsController],
  providers: [AdminPaymentsService, PrismaService],
})
export class AdminPaymentsModule {}
