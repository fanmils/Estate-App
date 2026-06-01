import { IsString, MinLength, IsOptional } from 'class-validator';

export class CreateVehicleDto {
  @IsString()
  @MinLength(2)
  plate: string;

  @IsOptional()
  @IsString()
  make?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  color?: string;
}
