import { IsNumber, IsOptional, IsString } from 'class-validator';

export class ConfirmPaymentDto {
  @IsNumber()
  amount: number;

  @IsOptional()
  @IsString()
  method?: string;

  @IsOptional()
  @IsString()
  reference?: string;
}
