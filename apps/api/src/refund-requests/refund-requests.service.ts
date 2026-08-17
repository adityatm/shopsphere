import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateRefundRequestDto } from './dto/create-refund-request.dto';

@Injectable()
export class RefundRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  // ============================================================
  // CREATE REFUND REQUEST
  // ============================================================

  async create(userId: string, dto: CreateRefundRequestDto) {
    // ----------------------------------------------------------
    // 1. Find order belonging to logged-in customer
    // ----------------------------------------------------------

    const order = await this.prisma.order.findFirst({
      where: {
        id: dto.orderId,
        userId,
      },
      include: {
        payment: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // ----------------------------------------------------------
    // 2. Order must be delivered
    // ----------------------------------------------------------

    if (order.status !== 'DELIVERED') {
      throw new BadRequestException(
        'Refund can only be requested for delivered orders',
      );
    }

    // ----------------------------------------------------------
    // 3. Payment must exist
    // ----------------------------------------------------------

    if (!order.payment) {
      throw new BadRequestException('Payment not found for this order');
    }

    // ----------------------------------------------------------
    // 4. Payment must be successful
    // ----------------------------------------------------------

    if (
      order.payment.status !== 'SUCCESS' &&
      order.payment.status !== 'REFUNDED'
    ) {
      throw new BadRequestException(
        'Refund cannot be requested for this payment',
      );
    }

    // ----------------------------------------------------------
    // 5. Check existing pending request
    // ----------------------------------------------------------

    const existingRequest = await this.prisma.refundRequest.findFirst({
      where: {
        orderId: order.id,
        userId,
        status: 'PENDING',
      },
    });

    if (existingRequest) {
      throw new BadRequestException(
        'A refund request is already pending for this order',
      );
    }

    // ----------------------------------------------------------
    // 6. Create refund request
    // ----------------------------------------------------------

    const refundRequest = await this.prisma.refundRequest.create({
      data: {
        orderId: order.id,
        userId,
        reason: dto.reason ?? null,
        status: 'PENDING',
      },
    });

    // ----------------------------------------------------------
    // 7. Return response
    // ----------------------------------------------------------

    return {
      message: 'Refund request submitted successfully',

      refundRequest,
    };
  }
}
