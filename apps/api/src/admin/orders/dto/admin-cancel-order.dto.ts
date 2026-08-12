import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AdminCancelOrderDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string;
}
