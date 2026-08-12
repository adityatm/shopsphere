import { IsIn, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class AdminOrdersQueryDto {
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  limit?: number = 10;

  @IsOptional()
  @IsIn([
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
  ])
  status?: string;

  @IsOptional()
  @IsString()
  search?: string;
}
