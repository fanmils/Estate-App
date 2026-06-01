import { IsOptional, IsEnum, IsInt, Min, IsDateString } from 'class-validator';

export enum OccupancyTypeDto {
  OWNER = 'OWNER',
  TENANT = 'TENANT',
}

export class UpdateProfileDto {
  @IsOptional()
  @IsEnum(OccupancyTypeDto)
  occupancyType?: OccupancyTypeDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  numberOfOccupants?: number;

  @IsOptional()
  @IsDateString()
  moveInDate?: string;
}
