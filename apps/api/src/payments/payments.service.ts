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

    const razorpayOrder = await this.razorpay.orders.create({
      amount: Math.round(Number(order.totalAmount) * 100),
      currency: 'INR',
      receipt: order.id,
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

  // Verify Payment
  async verifyPayment(userId: string, dto: VerifyPaymentDto) {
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

    if (payment.status === 'SUCCESS') {
      return {
        message: 'Payment already verified',
        payment,
      };
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      throw new Error('Razorpay secret is not configured');
    }

    const generatedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${dto.razorpayOrderId}|${dto.razorpayPaymentId}`)
      .digest('hex');

    if (generatedSignature !== dto.razorpaySignature) {
      await this.prisma.payment.update({
        where: {
          id: payment.id,
        },
        data: {
          status: 'FAILED',
          razorpayPaymentId: dto.razorpayPaymentId,
        },
      });

      throw new BadRequestException('Invalid payment signature');
    }

    if (payment.order.status !== 'PENDING') {
      throw new BadRequestException(
        `Order cannot be confirmed from ${payment.order.status}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Deduct inventory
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

        if (inventory.reservedQuantity < item.quantity) {
          throw new BadRequestException(
            `Reserved stock is insufficient for ${item.productName}`,
          );
        }

        if (inventory.quantity < item.quantity) {
          throw new BadRequestException(
            `Stock is insufficient for ${item.productName}`,
          );
        }

        await tx.inventory.update({
          where: {
            id: inventory.id,
          },
          data: {
            quantity: {
              decrement: item.quantity,
            },
            reservedQuantity: {
              decrement: item.quantity,
            },
          },
        });

        await tx.inventoryMovement.create({
          data: {
            inventoryId: inventory.id,
            type: 'OUT',
            quantity: item.quantity,
            note: `Payment ${payment.id} confirmed for order ${payment.orderId}`,
          },
        });
      }

      // 2. Payment SUCCESS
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

      // 3. Order CONFIRMED
      const updatedOrder = await tx.order.update({
        where: {
          id: payment.orderId,
        },
        data: {
          status: 'CONFIRMED',
        },
      });

      return {
        message: 'Payment verified successfully',
        payment: updatedPayment,
        order: updatedOrder,
      };
    });
  }
}
