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
import { EventsService } from './events.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateEventDto } from './dto/create-event.dto';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventsController {
  constructor(private service: EventsService) {}

  @Get()
  list(
    @Query('estateId') estateId: string,
    @Query('upcoming') upcoming?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number = 1,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number = 20,
  ) {
    return this.service.list(estateId, upcoming === 'true', page, limit);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
  create(
    @Query('estateId') estateId: string,
    @CurrentUser() user: any,
    @Body() dto: CreateEventDto,
  ) {
    return this.service.create(estateId, user.id, dto);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
  update(
    @Param('id') id: string,
    @Query('estateId') estateId: string,
    @Body() dto: Partial<CreateEventDto>,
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
