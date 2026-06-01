import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ChatService } from './chat.service';

const URL_DENY_PATTERN = /(https?:\/\/|ftp:\/\/|bit\.ly|tinyurl)/i;

@WebSocketGateway({ cors: { origin: '*' }, namespace: '/' })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  constructor(
    private chat: ChatService,
    private jwt: JwtService,
  ) {}

  async handleConnection(socket: Socket) {
    try {
      const token = socket.handshake.auth?.token as string;
      if (!token) { socket.disconnect(); return; }
      const payload = this.jwt.verify(token);
      socket.data.user = payload;
      socket.join(`user:${payload.sub}`);
    } catch {
      socket.disconnect();
    }
  }

  handleDisconnect(_socket: Socket) {}

  @SubscribeMessage('join_room')
  async handleJoinRoom(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const userId = socket.data.user?.sub;
    if (!userId) return;
    const room = await this.chat.getRoomById(data.roomId);
    if (!room) return socket.emit('error', { message: 'Room not found' });
    if (room.residentId !== userId && room.securityId !== userId) {
      return socket.emit('error', { message: 'Access denied' });
    }
    socket.join(`room:${data.roomId}`);
    return { joined: data.roomId };
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @MessageBody() data: { roomId: string; body: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const userId = socket.data.user?.sub;
    if (!userId) return;

    if (URL_DENY_PATTERN.test(data.body)) {
      socket.emit('message_blocked', { reason: 'Links are not allowed in chat.' });
      return;
    }

    const body = data.body?.trim();
    if (!body || body.length > 2000) return;

    const message = await this.chat.saveMessage(data.roomId, userId, body);
    this.server.to(`room:${data.roomId}`).emit('message_received', message);
    return message;
  }

  @SubscribeMessage('typing')
  handleTyping(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const userId = socket.data.user?.sub;
    socket.to(`room:${data.roomId}`).emit('user_typing', { userId });
  }

  @SubscribeMessage('read_receipt')
  async handleReadReceipt(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const userId = socket.data.user?.sub;
    if (!userId) return;
    await this.chat.markRead(data.roomId, userId);
    socket.to(`room:${data.roomId}`).emit('messages_read', { userId });
  }
}
