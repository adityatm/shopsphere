import { IsInt, IsPositive, Min } from 'class-validator';

export class CreateInventoryDto {
  @IsInt()
  @IsPositive()
  quantity: number;

  @IsInt()
  @Min(0)
  lowStockThreshold: number;
}
