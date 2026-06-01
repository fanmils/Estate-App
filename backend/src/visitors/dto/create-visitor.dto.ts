import { IsString, MinLength, IsOptional, IsDateString, IsBoolean } from 'class-validator';

export class CreateVisitorDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  purpose?: string;

  @IsOptional()
  @IsString()
  vehiclePlate?: string;

  @IsOptional()
  @IsBoolean()
  preRegistered?: boolean;

  @IsOptional()
  @IsDateString()
  expectedAt?: string;
}
