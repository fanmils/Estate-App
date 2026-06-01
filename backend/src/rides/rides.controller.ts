import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role, RideStatus } from '@prisma/client';
import { RidesService } from './rides.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequestRideDto } from './dto/request-ride.dto';

@Controller('rides')
@UseGuards(JwtAuthGuard)
export class RidesController {
  constructor(private service: RidesService) {}

  @Post('request')
  requestRide(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Body() dto: RequestRideDto,
  ) {
    return this.service.requestRide(user.id, estateId, dto);
  }

  @Get('mine')
  getMyRides(@CurrentUser() user: any, @Query('estateId') estateId: string) {
    return this.service.getMyRides(user.id, estateId);
  }

  @Put(':id/status')
  @UseGuards(RolesGuard)
  @Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
  updateStatus(
    @Param('id') id: string,
    @Query('estateId') estateId: string,
    @Body('status') status: RideStatus,
  ) {
    return this.service.updateRideStatus(id, estateId, status);
  }

  @Get('report')
  @UseGuards(RolesGuard)
  @Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
  getRideReport(@Query('estateId') estateId: string) {
    return this.service.getRideReport(estateId);
  }
}
