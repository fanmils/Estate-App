import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { AnnouncementsService } from './announcements.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';

@Controller('announcements')
@UseGuards(JwtAuthGuard)
export class AnnouncementsController {
  constructor(private service: AnnouncementsService) {}

  @Get()
  list(
    @Query('estateId') estateId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.service.list(estateId, page, limit);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
  create(
    @Query('estateId') estateId: string,
    @CurrentUser() user: any,
    @Body() dto: CreateAnnouncementDto,
  ) {
    return this.service.create(estateId, user.id, dto);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
  update(
    @Param('id') id: string,
    @Query('estateId') estateId: string,
    @Body() dto: Partial<CreateAnnouncementDto>,
  ) {
    return this.service.update(id, estateId, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
  remove(@Param('id') id: string, @Query('estateId') estateId: string) {
    return this.service.remove(id, estateId);
  }
}
