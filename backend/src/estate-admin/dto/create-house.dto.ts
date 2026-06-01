import { IsString, MinLength, IsOptional, IsEnum } from 'class-validator';

export enum UnitTypeDto {
  APARTMENT = 'APARTMENT',
  TERRACE = 'TERRACE',
  DETACHED = 'DETACHED',
  STUDIO = 'STUDIO',
}

export class CreateHouseDto {
  @IsString()
  @MinLength(1)
  houseNumber: string;

  @IsOptional()
  @IsString()
  blockId?: string;

  @IsOptional()
  @IsEnum(UnitTypeDto)
  unitType?: UnitTypeDto;
}
