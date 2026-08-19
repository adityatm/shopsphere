import {
  Body,
  Controller,
  Get,
  Patch,
  Query,
  Param,
  UseGuards,
  Post,
} from '@nestjs/common';

import { AdminRefundRequestsService } from './admin-refund-requests.service';

import { JwtAuthGuard } from '../../modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../modules/auth/guards/permissions.guard';
import { Permissions } from '../../modules/auth/decorators/permissions.decorator';
import { ReviewRefundRequestDto } from './dto/review-refund-request.dto';

@Controller('admin/refund-requests')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AdminRefundRequestsController {
  constructor(
    private readonly refundRequestsService: AdminRefundRequestsService,
  ) {}

  // ============================================================
  // GET ALL REFUND REQUESTS
  // ============================================================
  @Get()
  @Permissions('payments:read')
  findAll(@Query('status') status?: string) {
    return this.refundRequestsService.findAll(status);
  }

  // ============================================================
  // REVIEW REFUND REQUEST
  // ============================================================
  @Patch(':id/review')
  @Permissions('payments:refund')
  review(@Param('id') id: string, @Body() dto: ReviewRefundRequestDto) {
    return this.refundRequestsService.review(id, dto);
  }

  // ============================================================
  // SYNC PROCESSED REFUND REQUEST
  // ============================================================
  @Patch(':id/sync-processed')
  @Permissions('payments:refund')
  syncProcessed(@Param('id') id: string) {
    return this.refundRequestsService.syncProcessed(id);
  }

  @Post(':id/process')
  @Permissions('payments:refund')
  processRefund(@Param('id') id: string) {
    return this.refundRequestsService.processRefund(id);
  }
}
