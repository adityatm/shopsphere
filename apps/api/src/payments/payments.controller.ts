import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Param,
  UseGuards,
} from '@nestjs/common';

import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { PermissionsGuard } from '../modules/auth/guards/permissions.guard';

@Controller('payments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create')
  create(@Req() req: any, @Body() dto: CreatePaymentDto) {
    return this.paymentsService.createPayment(req.user.id, dto);
  }

  @Post('verify')
  verify(@Req() req: any, @Body() dto: VerifyPaymentDto) {
    return this.paymentsService.verifyPayment(req.user.id, dto);
  }

  @Get('order/:orderId')
  getPaymentByOrder(@Req() req: any, @Param('orderId') orderId: string) {
    return this.paymentsService.getPaymentByOrder(req.user.id, orderId);
  }
}
