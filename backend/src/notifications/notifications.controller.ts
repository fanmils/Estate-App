import {
  Controller,
  Get,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private service: NotificationsService) {}

  @Get()
  getNotifications(
    @CurrentUser() user: any,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    return this.service.getNotifications(user.id, page);
  }

  @Get('unread-count')
  getUnreadCount(@CurrentUser() user: any) {
    return this.service.getUnreadCount(user.id);
  }

  @Put(':id/read')
  markRead(@Param('id') id: string, @CurrentUser() user: any) {
    return this.service.markRead(id, user.id);
  }

  @Put('read-all')
  markAllRead(@CurrentUser() user: any) {
    return this.service.markAllRead(user.id);
  }

  @Get('preferences')
  getPreferences(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
  ) {
    return this.service.getPreferences(user.id, estateId);
  }

  @Put('preferences')
  upsertPreferences(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Body() body: { prefs: { category: string; channel: string; enabled: boolean }[] },
  ) {
    return this.service.upsertPreferences(user.id, estateId, body.prefs);
  }

  @Get('estate-config')
  @UseGuards(RolesGuard)
  @Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
  getEstateConfig(@Query('estateId') estateId: string) {
    return this.service.getEstateConfig(estateId);
  }

  @Put('estate-config')
  @UseGuards(RolesGuard)
  @Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
  upsertEstateConfig(
    @Query('estateId') estateId: string,
    @Body() body: { category: string; enabled: boolean },
  ) {
    return this.service.upsertEstateConfig(estateId, body.category, body.enabled);
  }
}
