import { IsString, MinLength, IsOptional } from 'class-validator';

export class CreateEstateDto {
  @IsString()
  @MinLength(3)
  name: string;

  @IsOptional()
  @IsString()
  primaryColor?: string;

  @IsOptional()
  @IsString()
  secondaryColor?: string;
}
