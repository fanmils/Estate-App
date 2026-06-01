import { IsString, IsNumber, IsEnum, IsOptional, IsBoolean } from 'class-validator';
import { LevyFrequency } from '@prisma/client';

export class CreateLevyDto {
  @IsString()
  name: string;

  @IsNumber()
  amount: number;

  @IsEnum(LevyFrequency)
  frequency: LevyFrequency;

  @IsOptional()
  @IsString()
  appliesTo?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
