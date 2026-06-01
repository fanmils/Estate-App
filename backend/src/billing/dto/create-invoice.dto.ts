import { IsString, IsNumber, IsDateString, IsOptional, IsBoolean, IsArray } from 'class-validator';

export class CreateInvoiceDto {
  @IsString()
  residentId: string;

  @IsString()
  houseId: string;

  @IsNumber()
  amount: number;

  @IsString()
  description: string;

  @IsDateString()
  dueDate: string;
}

export class BulkInvoiceDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  residentIds?: string[];

  @IsOptional()
  @IsBoolean()
  applyToAll?: boolean;

  @IsOptional()
  @IsString()
  blockId?: string;

  @IsNumber()
  amount: number;

  @IsString()
  description: string;

  @IsDateString()
  dueDate: string;
}
