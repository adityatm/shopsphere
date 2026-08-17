import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';

import { RefundRequestsService } from './refund-requests.service';
import { CreateRefundRequestDto } from './dto/create-refund-request.dto';

import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../modules/auth/guards/permissions.guard';

@Controller('refund-requests')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RefundRequestsController {
  constructor(private readonly refundRequestsService: RefundRequestsService) {}

  // ============================================================
  // CUSTOMER - CREATE REFUND REQUEST
  // ============================================================

  @Post()
  create(@Req() req: any, @Body() dto: CreateRefundRequestDto) {
    return this.refundRequestsService.create(req.user.id, dto);
  }
}
