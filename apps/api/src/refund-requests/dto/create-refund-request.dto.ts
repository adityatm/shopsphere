import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateRefundRequestDto {
  @IsString()
  @IsNotEmpty()
  orderId: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
