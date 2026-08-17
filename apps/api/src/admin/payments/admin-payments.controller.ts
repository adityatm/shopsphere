import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { AdminPaymentsService } from './admin-payments.service';
import { AdminPaymentQueryDto } from '../../payments/dto/admin-payment-query.dto';
import { CreateRefundDto } from './dto/create-refund.dto';

import { JwtAuthGuard } from '../../modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../modules/auth/guards/permissions.guard';
import { Permissions } from '../../modules/auth/decorators/permissions.decorator';

@Controller('admin/payments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AdminPaymentsController {
  constructor(private readonly paymentsService: AdminPaymentsService) {}

  @Get()
  @Permissions('payments:read')
  findAll(@Query() dto: AdminPaymentQueryDto) {
    return this.paymentsService.findAll(dto);
  }

  @Get(':id')
  @Permissions('payments:read')
  findOne(@Param('id') id: string) {
    return this.paymentsService.findOne(id);
  }

  @Post(':id/refund')
  @Permissions('payments:refund')
  refund(@Param('id') id: string, @Body() dto: CreateRefundDto) {
    return this.paymentsService.refund(id, dto);
  }
}
