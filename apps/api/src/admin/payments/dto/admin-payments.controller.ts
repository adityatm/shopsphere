import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../modules/auth/guards/permissions.guard';
import { Permissions } from '../../../modules/auth/decorators/permissions.decorator';
import { AdminPaymentsService } from '../admin-payments.service';
import { AdminPaymentQueryDto } from '../../../payments/dto/admin-payment-query.dto';

@Controller('admin/payments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions('payments:read')
export class AdminPaymentsController {
  constructor(private readonly paymentsService: AdminPaymentsService) {}

  @Get()
  findAll(@Query() dto: AdminPaymentQueryDto) {
    return this.paymentsService.findAll(dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.paymentsService.findOne(id);
  }
}
