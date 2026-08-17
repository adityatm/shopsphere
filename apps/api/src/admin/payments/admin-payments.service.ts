import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { AdminPaymentQueryDto } from '../../payments/dto/admin-payment-query.dto';
import { PrismaService } from '../../prisma/prisma.service';

import { CreateRefundDto } from './dto/create-refund.dto';
import Razorpay from 'razorpay';
import { randomUUID } from 'crypto';

@Injectable()
export class AdminPaymentsService {
  private readonly razorpay: Razorpay;

  constructor(private readonly prisma: PrismaService) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      throw new Error('Razorpay credentials are not configured');
    }

    this.razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }

  async findAll(dto: AdminPaymentQueryDto) {
    const page = Math.max(Number(dto.page) || 1, 1);
    const limit = Math.min(Math.max(Number(dto.limit) || 10, 1), 100);

    const skip = (page - 1) * limit;

    const where: any = {};

    if (dto.status) {
      where.status = dto.status;
    }

    if (dto.search) {
      where.OR = [
        {
          razorpayOrderId: {
            contains: dto.search,
            mode: 'insensitive',
          },
        },
        {
          razorpayPaymentId: {
            contains: dto.search,
            mode: 'insensitive',
          },
        },
        {
          order: {
            id: {
              contains: dto.search,
              mode: 'insensitive',
            },
          },
        },
        {
          order: {
            user: {
              email: {
                contains: dto.search,
                mode: 'insensitive',
              },
            },
          },
        },
      ];
    }

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,

        orderBy: {
          createdAt: 'desc',
        },

        skip,
        take: limit,

        select: {
          id: true,
          orderId: true,
          amount: true,
          status: true,
          provider: true,

          razorpayOrderId: true,
          razorpayPaymentId: true,

          createdAt: true,
          updatedAt: true,

          order: {
            select: {
              id: true,
              status: true,
              totalAmount: true,

              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },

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
      }),

      this.prisma.payment.count({
        where,
      }),
    ]);

    return {
      data: payments,

      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        orderId: true,
        amount: true,
        status: true,
        provider: true,

        razorpayOrderId: true,
        razorpayPaymentId: true,
        razorpaySignature: true,

        createdAt: true,
        updatedAt: true,

        order: {
          select: {
            id: true,
            status: true,
            subtotal: true,
            shippingAmount: true,
            taxAmount: true,
            discountAmount: true,
            totalAmount: true,
            createdAt: true,

            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },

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
          },
        },

        refunds: {
          select: {
            id: true,
            amount: true,
            status: true,
            razorpayRefundId: true,
            receipt: true,
            reason: true,
            createdAt: true,
            updatedAt: true,
          },

          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  async refund(paymentId: string, dto: CreateRefundDto) {
    const payment = await this.prisma.payment.findUnique({
      where: {
        id: paymentId,
      },
      include: {
        refunds: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== 'SUCCESS') {
      throw new BadRequestException('Only successful payments can be refunded');
    }

    if (!payment.razorpayPaymentId) {
      throw new BadRequestException('Razorpay payment ID not found');
    }

    const requestedAmount = Number(dto.amount);

    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      throw new BadRequestException('Refund amount must be greater than zero');
    }

    const processedRefunds = payment.refunds
      .filter((refund) => refund.status === 'PROCESSED')
      .reduce((total, refund) => total + Number(refund.amount), 0);

    const pendingRefunds = payment.refunds
      .filter((refund) => refund.status === 'PENDING')
      .reduce((total, refund) => total + Number(refund.amount), 0);

    const totalRefunded = processedRefunds + pendingRefunds;

    const paymentAmount = Number(payment.amount);

    const remainingAmount = paymentAmount - totalRefunded;

    if (requestedAmount > remainingAmount) {
      throw new BadRequestException(
        `Refund amount exceeds remaining refundable amount of ₹${remainingAmount.toFixed(2)}`,
      );
    }

    /*
     * ----------------------------------------------------
     * 1. Fetch actual Razorpay payment
     * ----------------------------------------------------
     */

    let razorpayPayment: any;

    try {
      razorpayPayment = await this.razorpay.payments.fetch(
        payment.razorpayPaymentId,
      );
    } catch (error: any) {
      throw new BadRequestException(
        error?.error?.description ||
          error?.description ||
          'Unable to fetch Razorpay payment',
      );
    }

    /*
     * ----------------------------------------------------
     * 2. Verify Razorpay payment is captured
     * ----------------------------------------------------
     */

    if (razorpayPayment.order_id !== payment.razorpayOrderId) {
      throw new BadRequestException(
        'Razorpay payment does not belong to this order',
      );
    }

    if (
      razorpayPayment.status !== 'captured' ||
      razorpayPayment.captured !== true
    ) {
      throw new BadRequestException(
        `Razorpay payment is not captured. Current status: ${razorpayPayment.status}`,
      );
    }

    /*
     * ----------------------------------------------------
     * 3. Verify Razorpay payment amount
     * ----------------------------------------------------
     */

    const razorpayPaymentAmount = Number(razorpayPayment.amount) / 100;

    if (Math.abs(razorpayPaymentAmount - paymentAmount) > 0.01) {
      throw new BadRequestException(
        'Payment amount mismatch between ShopSphere and Razorpay',
      );
    }

    /*
     * ----------------------------------------------------
     * 4. Check Razorpay already refunded amount
     * ----------------------------------------------------
     */

    const razorpayRefundedAmount =
      Number(razorpayPayment.amount_refunded ?? 0) / 100;

    const razorpayRemainingAmount =
      razorpayPaymentAmount - razorpayRefundedAmount;

    if (requestedAmount > razorpayRemainingAmount) {
      throw new BadRequestException(
        `Refund amount exceeds Razorpay refundable amount of ₹${razorpayRemainingAmount.toFixed(2)}`,
      );
    }

    /*
     * ----------------------------------------------------
     * 5. Convert INR → paise
     * ----------------------------------------------------
     */

    const amountInPaise = Math.round(requestedAmount * 100);
    const idempotencyKey = randomUUID();

    /*
     * ----------------------------------------------------
     * 6. Create Razorpay refund
     * ----------------------------------------------------
     */

    let razorpayRefund: any;

    try {
      const keyId = process.env.RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;

      if (!keyId || !keySecret) {
        throw new Error('Razorpay credentials are not configured');
      }

      const credentials = Buffer.from(`${keyId}:${keySecret}`).toString(
        'base64',
      );

      const response = await fetch(
        `https://api.razorpay.com/v1/payments/${payment.razorpayPaymentId}/refund`,
        {
          method: 'POST',

          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/json',
            'X-Refund-Idempotency': idempotencyKey,
          },

          body: JSON.stringify({
            amount: amountInPaise,
            receipt: `refund_${payment.id}_${idempotencyKey}`,
            notes: {
              orderId: payment.orderId,
              reason: dto.reason ?? 'Customer refund',
            },
          }),
        },
      );

      const responseData = await response.json();

      if (!response.ok) {
        throw new BadRequestException(
          responseData?.error?.description ||
            'Refund request failed with Razorpay',
        );
      }

      razorpayRefund = responseData;
    } catch (error: any) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new BadRequestException(
        error?.message || 'Refund request failed with Razorpay',
      );
    }
    /*
     * ----------------------------------------------------
     * 7. Save refund in database
     * ----------------------------------------------------
     */

    const refundAmount = Number(razorpayRefund.amount) / 100;

    const refund = await this.prisma.refund.create({
      data: {
        paymentId: payment.id,

        amount: refundAmount,

        status: razorpayRefund.status === 'processed' ? 'PROCESSED' : 'PENDING',

        razorpayRefundId: razorpayRefund.id,

        receipt: razorpayRefund.receipt ?? null,

        reason: dto.reason ?? null,
      },
    });

    // ----------------------------------------------------
    // Update approved refund request
    // ----------------------------------------------------

    if (refund.status === 'PROCESSED') {
      await this.prisma.refundRequest.updateMany({
        where: {
          orderId: payment.orderId,
          status: 'APPROVED',
        },
        data: {
          status: 'PROCESSED',
          processedAt: new Date(),
        },
      });
    }

    /*
     * ----------------------------------------------------
     * 8. Calculate total refunded amount
     * ----------------------------------------------------
     */

    const newTotalRefunded = totalRefunded + refundAmount;

    /*
     * ----------------------------------------------------
     * 9. Update Payment status
     * ----------------------------------------------------
     */

    let paymentStatus: 'SUCCESS' | 'REFUNDED' = payment.status;

    if (newTotalRefunded >= paymentAmount && refund.status === 'PROCESSED') {
      await this.prisma.$transaction([
        this.prisma.payment.update({
          where: {
            id: payment.id,
          },
          data: {
            status: 'REFUNDED',
          },
        }),

        this.prisma.refundRequest.updateMany({
          where: {
            orderId: payment.orderId,
            status: 'APPROVED',
          },
          data: {
            status: 'PROCESSED',
            processedAt: new Date(),
          },
        }),
      ]);

      paymentStatus = 'REFUNDED';
    }

    /*
     * ----------------------------------------------------
     * 10. Return response
     * ----------------------------------------------------
     */

    return {
      message: 'Refund processed successfully',

      refund,

      payment: {
        id: payment.id,
        status: paymentStatus,
        amount: payment.amount,
      },

      refundSummary: {
        paymentAmount,

        refundedAmount: newTotalRefunded,

        remainingAmount: paymentAmount - newTotalRefunded,
      },
    };
  }
}
