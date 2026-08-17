import { Module } from '@nestjs/common';

import { AdminRefundRequestsController } from './admin-refund-requests.controller';
import { AdminRefundRequestsService } from './admin-refund-requests.service';

@Module({
  controllers: [AdminRefundRequestsController],
  providers: [AdminRefundRequestsService],
})
export class AdminRefundRequestsModule {}
