import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateVehicleDto } from './dto/create-vehicle.dto';

@Controller('vehicles')
@UseGuards(JwtAuthGuard)
export class VehiclesController {
  constructor(private service: VehiclesService) {}

  @Get()
  list(@CurrentUser() user: any, @Query('estateId') estateId: string) {
    return this.service.list(user.id, estateId);
  }

  @Post()
  create(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Body() dto: CreateVehicleDto,
  ) {
    return this.service.create(user.id, estateId, dto);
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
  ) {
    return this.service.remove(id, user.id, estateId);
  }
}
