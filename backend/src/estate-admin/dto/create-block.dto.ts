import { IsString, MinLength } from 'class-validator';

export class CreateBlockDto {
  @IsString()
  @MinLength(1)
  name: string;
}
