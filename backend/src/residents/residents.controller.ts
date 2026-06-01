import { Controller, Get, Post, Put, Body, Query, UseGuards } from '@nestjs/common';
import { ResidentsService } from './residents.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JoinEstateDto } from './dto/join-estate.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Controller('residents')
@UseGuards(JwtAuthGuard)
export class ResidentsController {
  constructor(private service: ResidentsService) {}

  @Get('me')
  getMyProfile(@CurrentUser() user: any) {
    return this.service.getMyProfile(user.id);
  }

  @Post('join')
  joinEstate(@CurrentUser() user: any, @Body() dto: JoinEstateDto) {
    return this.service.joinEstate(user.id, dto);
  }

  @Put('me')
  updateProfile(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.service.updateProfile(user.id, estateId, dto);
  }
}
