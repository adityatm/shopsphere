import { Module } from '@nestjs/common';

import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

import { PaymentsWebhookController } from './payments-webhook.controller';
import { PaymentsWebhookService } from './payments-webhook.service';

import { PrismaModule } from '../prisma/prisma.module';
import { RazorpayModule } from '../integrations/razorpay/razorpay.module';

@Module({
  imports: [PrismaModule, RazorpayModule],

  controllers: [PaymentsController, PaymentsWebhookController],

  providers: [PaymentsService, PaymentsWebhookService],
})
export class PaymentsModule {}
