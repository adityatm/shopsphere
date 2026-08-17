import { BadRequestException, Injectable } from '@nestjs/common';

import * as crypto from 'crypto';

@Injectable()
export class PaymentsWebhookService {
  async handleRazorpayWebhook(rawBody: Buffer, signature: string) {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!secret) {
      throw new Error('RAZORPAY_WEBHOOK_SECRET is not configured');
    }

    // ----------------------------------------------------------
    // Generate signature from RAW request body
    // ----------------------------------------------------------

    const generatedSignature = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    // ----------------------------------------------------------
    // Compare signatures safely
    // ----------------------------------------------------------

    const generatedBuffer = Buffer.from(generatedSignature, 'utf8');

    const receivedBuffer = Buffer.from(signature, 'utf8');

    if (
      generatedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(generatedBuffer, receivedBuffer)
    ) {
      throw new BadRequestException('Invalid Razorpay webhook signature');
    }

    // ----------------------------------------------------------
    // Parse verified payload
    // ----------------------------------------------------------

    const payload = JSON.parse(rawBody.toString('utf8'));

    console.log('========== RAZORPAY WEBHOOK VERIFIED ==========');

    console.log({
      event: payload?.event,
      accountId: payload?.account_id,
    });

    return {
      received: true,
      message: 'Razorpay webhook verified successfully',
    };
  }
}
