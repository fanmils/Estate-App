import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private service: ChatService) {}

  @Post('rooms')
  createOrGetRoom(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
  ) {
    return this.service.getOrCreateRoom(user.id, estateId);
  }

  @Get('rooms/mine')
  getMyRooms(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
  ) {
    return this.service.getMyRooms(user.id, estateId);
  }

  @Get('rooms/:id/messages')
  getMessages(
    @Param('id') roomId: string,
    @CurrentUser() user: any,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
  ) {
    return this.service.getRoomMessages(roomId, user.id, page);
  }

  @Post('rooms/:id/read')
  markRead(
    @Param('id') roomId: string,
    @CurrentUser() user: any,
  ) {
    return this.service.markRead(roomId, user.id);
  }
}
