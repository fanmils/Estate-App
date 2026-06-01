import { IsString, MinLength, IsOptional, IsArray } from 'class-validator';

export class CreateMaintenanceDto {
  @IsString()
  @MinLength(1)
  title: string;

  @IsString()
  @MinLength(1)
  description: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];
}
