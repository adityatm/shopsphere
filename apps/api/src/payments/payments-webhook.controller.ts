import {
  BadRequestException,
  Controller,
  Headers,
  Post,
  Req,
} from '@nestjs/common';

import { Request } from 'express';

import { PaymentsWebhookService } from './payments-webhook.service';

@Controller('payments/webhook')
export class PaymentsWebhookController {
  constructor(
    private readonly paymentsWebhookService: PaymentsWebhookService,
  ) {}

  @Post('razorpay')
  handleRazorpayWebhook(
    @Req() req: Request,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    if (!signature) {
      throw new BadRequestException('Razorpay webhook signature is missing');
    }

    const rawBody = req.body as Buffer;

    console.log('========== WEBHOOK DEBUG ==========');
    console.log('Signature:', signature);
    console.log('Raw body exists:', Buffer.isBuffer(rawBody));
    console.log('Raw body length:', rawBody?.length);

    if (!Buffer.isBuffer(rawBody)) {
      throw new BadRequestException('Webhook raw body is missing');
    }

    return this.paymentsWebhookService.handleRazorpayWebhook(
      rawBody,
      signature,
    );
  }
}
