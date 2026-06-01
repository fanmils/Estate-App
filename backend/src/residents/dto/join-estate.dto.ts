import { IsString, IsOptional, IsEnum, IsInt, Min } from 'class-validator';

export enum OccupancyTypeDto {
  OWNER = 'OWNER',
  TENANT = 'TENANT',
}

export class JoinEstateDto {
  @IsString()
  estateId: string;

  @IsOptional()
  @IsString()
  houseNumber?: string;

  @IsOptional()
  @IsString()
  blockId?: string;

  @IsOptional()
  @IsEnum(OccupancyTypeDto)
  occupancyType?: OccupancyTypeDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  numberOfOccupants?: number;
}
