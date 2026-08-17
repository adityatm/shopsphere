import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import Razorpay from 'razorpay';
import * as crypto from 'crypto';

import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class PaymentsService {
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

  // ============================================================
  // CREATE RAZORPAY PAYMENT ORDER
  // ============================================================

  async createPayment(userId: string, dto: CreatePaymentDto) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: dto.orderId,
        userId,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== 'PENDING') {
      throw new BadRequestException(
        'Payment can only be created for pending orders',
      );
    }

    const existingPayment = await this.prisma.payment.findUnique({
      where: {
        orderId: order.id,
      },
    });

    if (existingPayment?.status === 'SUCCESS') {
      throw new BadRequestException('Order is already paid');
    }

    if (
      existingPayment?.status === 'PENDING' &&
      existingPayment.razorpayOrderId
    ) {
      return {
        paymentId: existingPayment.id,
        orderId: order.id,
        razorpayOrderId: existingPayment.razorpayOrderId,
        amount: Math.round(Number(existingPayment.amount) * 100),
        currency: 'INR',
        keyId: process.env.RAZORPAY_KEY_ID,
      };
    }

    const razorpayOrder = await this.razorpay.orders.create({
      amount: Math.round(Number(order.totalAmount) * 100),
      currency: 'INR',
      receipt: order.id,
    });

    console.log('========== RAZORPAY ORDER ==========');

    console.log({
      id: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      status: razorpayOrder.status,
    });

    const payment = await this.prisma.payment.upsert({
      where: {
        orderId: order.id,
      },
      update: {
        amount: order.totalAmount,
        status: 'PENDING',
        provider: 'RAZORPAY',
        razorpayOrderId: razorpayOrder.id,
        razorpayPaymentId: null,
        razorpaySignature: null,
      },
      create: {
        orderId: order.id,
        amount: order.totalAmount,
        status: 'PENDING',
        provider: 'RAZORPAY',
        razorpayOrderId: razorpayOrder.id,
      },
    });

    return {
      paymentId: payment.id,
      orderId: order.id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    };
  }

  // ============================================================
  // VERIFY PAYMENT
  // ============================================================

  async verifyPayment(userId: string, dto: VerifyPaymentDto) {
    // ----------------------------------------------------------
    // 1. Find payment belonging to this customer
    // ----------------------------------------------------------

    const payment = await this.prisma.payment.findFirst({
      where: {
        razorpayOrderId: dto.razorpayOrderId,
        order: {
          userId,
        },
      },
      include: {
        order: {
          include: {
            items: true,
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    // ----------------------------------------------------------
    // 2. Already successful
    // ----------------------------------------------------------

    if (payment.status === 'SUCCESS') {
      return {
        message: 'Payment already verified',
        payment,
      };
    }

    // ----------------------------------------------------------
    // 3. Order must still be pending
    // ----------------------------------------------------------

    if (payment.order.status !== 'PENDING') {
      throw new BadRequestException(
        `Order cannot be confirmed from ${payment.order.status}`,
      );
    }

    // ----------------------------------------------------------
    // 4. Razorpay secret
    // ----------------------------------------------------------

    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      throw new Error('Razorpay secret is not configured');
    }

    // ----------------------------------------------------------
    // 5. Stored Razorpay Order ID
    // ----------------------------------------------------------

    const storedRazorpayOrderId = payment.razorpayOrderId;

    if (!storedRazorpayOrderId) {
      throw new BadRequestException('Razorpay order ID is missing');
    }

    // ----------------------------------------------------------
    // 6. Browser Order ID must match DB Order ID
    // ----------------------------------------------------------

    if (dto.razorpayOrderId !== storedRazorpayOrderId) {
      throw new BadRequestException('Razorpay order ID mismatch');
    }

    // ----------------------------------------------------------
    // 7. Generate Razorpay signature
    // ----------------------------------------------------------

    const generatedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${storedRazorpayOrderId}|${dto.razorpayPaymentId}`)
      .digest('hex');

    // ----------------------------------------------------------
    // 8. Timing-safe signature comparison
    // ----------------------------------------------------------

    let signaturesMatch = false;

    try {
      const generatedBuffer = Buffer.from(generatedSignature, 'utf8');

      const receivedBuffer = Buffer.from(dto.razorpaySignature, 'utf8');

      if (generatedBuffer.length === receivedBuffer.length) {
        signaturesMatch = crypto.timingSafeEqual(
          generatedBuffer,
          receivedBuffer,
        );
      }
    } catch {
      signaturesMatch = false;
    }

    if (!signaturesMatch) {
      throw new BadRequestException('Invalid payment signature');
    }

    // ----------------------------------------------------------
    // 9. Fetch actual payment from Razorpay
    // ----------------------------------------------------------

    let razorpayPayment;

    try {
      razorpayPayment = await this.razorpay.payments.fetch(
        dto.razorpayPaymentId,
      );
    } catch (error) {
      console.error('Razorpay payment fetch failed:', error);

      throw new BadRequestException('Unable to verify payment with Razorpay');
    }

    // ----------------------------------------------------------
    // 10. Verify payment belongs to our Razorpay Order
    // ----------------------------------------------------------

    if (razorpayPayment.order_id !== storedRazorpayOrderId) {
      throw new BadRequestException(
        'Razorpay payment does not belong to this order',
      );
    }

    // ----------------------------------------------------------
    // 11. Verify payment amount
    // ----------------------------------------------------------

    const expectedAmount = Math.round(Number(payment.amount) * 100);

    if (razorpayPayment.amount !== expectedAmount) {
      throw new BadRequestException('Payment amount mismatch');
    }

    // ----------------------------------------------------------
    // 12. Verify currency
    // ----------------------------------------------------------

    if (razorpayPayment.currency !== 'INR') {
      throw new BadRequestException('Invalid payment currency');
    }

    // ----------------------------------------------------------
    // 13. Verify captured status
    // ----------------------------------------------------------

    if (razorpayPayment.status === 'failed') {
      await this.prisma.$transaction(async (tx) => {
        const currentPayment = await tx.payment.findUnique({
          where: {
            id: payment.id,
          },
        });

        if (!currentPayment) {
          throw new NotFoundException('Payment not found');
        }

        if (currentPayment.status === 'SUCCESS') {
          return;
        }

        if (currentPayment.status === 'FAILED') {
          return;
        }

        await this.releaseReservedInventory(
          tx,
          payment.orderId,
          payment.order.items,
        );

        await tx.payment.update({
          where: {
            id: payment.id,
          },
          data: {
            status: 'FAILED',
            razorpayPaymentId: dto.razorpayPaymentId,
          },
        });

        await tx.order.update({
          where: {
            id: payment.orderId,
          },
          data: {
            status: 'CANCELLED',
          },
        });
      });

      throw new BadRequestException('Payment failed');
    }

    if (razorpayPayment.status !== 'captured' || !razorpayPayment.captured) {
      throw new BadRequestException(
        `Payment is not captured. Current status: ${razorpayPayment.status}`,
      );
    }

    // ----------------------------------------------------------
    // 14. Database transaction
    // ----------------------------------------------------------

    return this.prisma.$transaction(async (tx) => {
      // ----------------------------------------------
      // Re-check payment inside transaction
      // ----------------------------------------------

      const currentPayment = await tx.payment.findUnique({
        where: {
          id: payment.id,
        },
      });

      if (!currentPayment) {
        throw new NotFoundException('Payment not found');
      }

      if (currentPayment.status === 'SUCCESS') {
        return {
          message: 'Payment already verified',
          payment: currentPayment,
        };
      }

      // ----------------------------------------------
      // 15. Deduct inventory
      // ----------------------------------------------

      // ----------------------------------------------
      // 15. Confirm reserved inventory atomically
      // ----------------------------------------------

      for (const item of payment.order.items) {
        const inventory = await tx.inventory.findUnique({
          where: {
            productId: item.productId,
          },
        });

        if (!inventory) {
          throw new NotFoundException(
            `Inventory not found for ${item.productName}`,
          );
        }

        const updated = await tx.$executeRaw`
          UPDATE "Inventory"
          SET
            "quantity" = "quantity" - ${item.quantity},
            "reservedQuantity" = "reservedQuantity" - ${item.quantity},
            "updatedAt" = NOW()
          WHERE
            "id" = ${inventory.id}
            AND "quantity" >= ${item.quantity}
            AND "reservedQuantity" >= ${item.quantity}
        `;

        if (updated === 0) {
          throw new BadRequestException(
            `Reserved stock is insufficient for ${item.productName}`,
          );
        }

        await tx.inventoryMovement.create({
          data: {
            inventoryId: inventory.id,
            type: 'OUT',
            quantity: item.quantity,
            note: `Payment ${payment.id} confirmed for order ${payment.orderId}`,
          },
        });
      }

      // ----------------------------------------------
      // 16. Payment SUCCESS
      // ----------------------------------------------

      const updatedPayment = await tx.payment.update({
        where: {
          id: payment.id,
        },
        data: {
          status: 'SUCCESS',
          razorpayPaymentId: dto.razorpayPaymentId,
          razorpaySignature: dto.razorpaySignature,
        },
      });

      // ----------------------------------------------
      // 17. Order CONFIRMED
      // ----------------------------------------------
      const updatedOrder = await tx.order.update({
        where: {
          id: payment.orderId,
        },
        data: {
          status: 'CONFIRMED',
        },
      });

      // ----------------------------------------------
      // 18. Remove purchased cart items
      // ----------------------------------------------
      const cartItemIds = payment.order.items
        .map((item) => item.cartItemId)
        .filter((id): id is string => id !== null);

      if (cartItemIds.length > 0) {
        await tx.cartItem.deleteMany({
          where: {
            id: {
              in: cartItemIds,
            },
            cart: {
              userId,
            },
          },
        });
      }

      return {
        message: 'Payment verified successfully',
        payment: updatedPayment,
        order: updatedOrder,
      };
    });
  }

  // Release Reserved Inventory
  private async releaseReservedInventory(
    tx: Prisma.TransactionClient,
    orderId: string,
    items: {
      productId: string;
      productName: string;
      quantity: number;
    }[],
  ) {
    for (const item of items) {
      const inventory = await tx.inventory.findUnique({
        where: {
          productId: item.productId,
        },
      });

      if (!inventory) {
        throw new NotFoundException(
          `Inventory not found for ${item.productName}`,
        );
      }

      if (inventory.reservedQuantity < item.quantity) {
        throw new BadRequestException(
          `Reserved stock is insufficient for ${item.productName}`,
        );
      }

      await tx.inventory.update({
        where: {
          id: inventory.id,
        },
        data: {
          reservedQuantity: {
            decrement: item.quantity,
          },
        },
      });

      await tx.inventoryMovement.create({
        data: {
          inventoryId: inventory.id,
          type: 'RELEASE',
          quantity: item.quantity,
          note: `Payment failed for order ${orderId}`,
        },
      });
    }
  }

  // ============================================================
  // GET PAYMENT BY ORDER
  // ============================================================

  async getPaymentByOrder(userId: string, orderId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: {
        orderId,
        order: {
          userId,
        },
      },
      include: {
        order: {
          include: {
            items: true,
            shippingAddress: true,
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }
}
