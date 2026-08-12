import { IsInt, IsOptional, IsPositive, IsString } from 'class-validator';

export class AdjustStockDto {
  @IsInt()
  @IsPositive()
  quantity: number;

  @IsOptional()
  @IsString()
  note?: string;
}
