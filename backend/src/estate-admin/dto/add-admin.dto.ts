import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class AddAdminDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  tempPassword?: string;
}
