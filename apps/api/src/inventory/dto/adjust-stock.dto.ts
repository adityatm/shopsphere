import { IsInt, IsPositive } from 'class-validator';

export class AdjustStockDto {
  @IsInt()
  @IsPositive()
  quantity: number;
}
