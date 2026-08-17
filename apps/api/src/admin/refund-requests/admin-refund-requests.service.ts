import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { ReviewRefundRequestDto } from './dto/review-refund-request.dto';

@Injectable()
export class AdminRefundRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  // ============================================================
  // GET ALL REFUND REQUESTS
  // ============================================================

  async findAll(status?: string) {
    const where: any = {};

    if (status) {
      where.status = status;
    }

    const refundRequests = await this.prisma.refundRequest.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },

      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },

        order: {
          select: {
            id: true,
            status: true,
            subtotal: true,
            shippingAmount: true,
            taxAmount: true,
            discountAmount: true,
            totalAmount: true,

            items: {
              select: {
                id: true,
                productId: true,
                productName: true,
                sku: true,
                price: true,
                quantity: true,
                total: true,
              },
            },

            payment: {
              select: {
                id: true,
                amount: true,
                status: true,
                provider: true,
                razorpayOrderId: true,
                razorpayPaymentId: true,

                refunds: {
                  select: {
                    id: true,
                    amount: true,
                    status: true,
                    razorpayRefundId: true,
                    reason: true,
                    createdAt: true,
                  },

                  orderBy: {
                    createdAt: 'desc',
                  },
                },
              },
            },
          },
        },
      },
    });

    return {
      data: refundRequests,
      total: refundRequests.length,
    };
  }

  // ============================================================
  // REVIEW REFUND REQUEST
  // ============================================================

  async review(refundRequestId: string, dto: ReviewRefundRequestDto) {
    // ----------------------------------------------------------
    // 1. Find refund request
    // ----------------------------------------------------------

    const refundRequest = await this.prisma.refundRequest.findUnique({
      where: {
        id: refundRequestId,
      },
    });

    if (!refundRequest) {
      throw new NotFoundException('Refund request not found');
    }

    // ----------------------------------------------------------
    // 2. Request must be pending
    // ----------------------------------------------------------

    if (refundRequest.status !== 'PENDING') {
      throw new BadRequestException(
        `Refund request is already ${refundRequest.status}`,
      );
    }

    // ----------------------------------------------------------
    // 3. Reject request
    // ----------------------------------------------------------

    if (dto.status === 'REJECTED') {
      const updatedRequest = await this.prisma.refundRequest.update({
        where: {
          id: refundRequest.id,
        },
        data: {
          status: 'REJECTED',
          adminReason: dto.adminReason ?? null,
          reviewedAt: new Date(),
        },
      });

      return {
        message: 'Refund request rejected',
        refundRequest: updatedRequest,
      };
    }

    // ----------------------------------------------------------
    // 4. Approve request
    // ----------------------------------------------------------

    const updatedRequest = await this.prisma.refundRequest.update({
      where: {
        id: refundRequest.id,
      },
      data: {
        status: 'APPROVED',
        adminReason: dto.adminReason ?? null,
        reviewedAt: new Date(),
      },
    });

    return {
      message: 'Refund request approved',
      refundRequest: updatedRequest,
    };
  }

  // ============================================================
  // SYNC PROCESSED REFUND REQUEST
  // ============================================================

  async syncProcessed(refundRequestId: string) {
    // ----------------------------------------------------------
    // 1. Find refund request with payment + refunds
    // ----------------------------------------------------------

    const refundRequest = await this.prisma.refundRequest.findUnique({
      where: {
        id: refundRequestId,
      },

      include: {
        order: {
          include: {
            payment: {
              include: {
                refunds: true,
              },
            },
          },
        },
      },
    });

    if (!refundRequest) {
      throw new NotFoundException('Refund request not found');
    }

    // ----------------------------------------------------------
    // 2. Request must be APPROVED
    // ----------------------------------------------------------

    if (refundRequest.status !== 'APPROVED') {
      throw new BadRequestException(
        `Refund request cannot be synced from ${refundRequest.status}`,
      );
    }

    // ----------------------------------------------------------
    // 3. Payment must exist
    // ----------------------------------------------------------

    const payment = refundRequest.order.payment;

    if (!payment) {
      throw new NotFoundException('Payment not found for this order');
    }

    // ----------------------------------------------------------
    // 4. Payment must be REFUNDED
    // ----------------------------------------------------------

    if (payment.status !== 'REFUNDED') {
      throw new BadRequestException(
        `Payment is not fully refunded. Current status: ${payment.status}`,
      );
    }

    // ----------------------------------------------------------
    // 5. Calculate total processed refunds
    // ----------------------------------------------------------

    const processedRefundAmount = payment.refunds
      .filter((refund) => refund.status === 'PROCESSED')
      .reduce((total, refund) => total + Number(refund.amount), 0);

    const paymentAmount = Number(payment.amount);

    // ----------------------------------------------------------
    // 6. Verify full amount was refunded
    // ----------------------------------------------------------

    if (processedRefundAmount < paymentAmount) {
      throw new BadRequestException(
        `Refund is incomplete. Refunded ₹${processedRefundAmount.toFixed(
          2,
        )} of ₹${paymentAmount.toFixed(2)}`,
      );
    }

    // ----------------------------------------------------------
    // 7. Mark RefundRequest as PROCESSED
    // ----------------------------------------------------------

    const updatedRequest = await this.prisma.refundRequest.update({
      where: {
        id: refundRequest.id,
      },

      data: {
        status: 'PROCESSED',
        processedAt: new Date(),
      },
    });

    return {
      message: 'Refund request marked as processed',
      refundRequest: updatedRequest,
      refundSummary: {
        paymentAmount,
        refundedAmount: processedRefundAmount,
        remainingAmount: Math.max(paymentAmount - processedRefundAmount, 0),
      },
    };
  }
}
