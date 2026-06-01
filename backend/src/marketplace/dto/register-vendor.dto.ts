import { IsString, IsOptional, MinLength } from 'class-validator';

export class RegisterVendorDto {
  @IsString()
  @MinLength(2)
  businessName: string;

  @IsString()
  @IsOptional()
  description?: string;
}
