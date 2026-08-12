import { IsEnum } from 'class-validator';
import { OrderStatus } from '@prisma/client';

export class AdminUpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;
}
