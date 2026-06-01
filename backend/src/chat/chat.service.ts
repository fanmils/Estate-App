import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService) {}

  async getOrCreateRoom(residentId: string, estateId: string) {
    const existing = await this.prisma.chatRoom.findFirst({
      where: { residentId, estateId },
    });
    if (existing) return existing;
    return this.prisma.chatRoom.create({
      data: { residentId, estateId },
    });
  }

  async getMyRooms(userId: string, estateId: string) {
    return this.prisma.chatRoom.findMany({
      where: {
        estateId,
        OR: [{ residentId: userId }, { securityId: userId }],
      },
      include: {
        messages: {
          orderBy: { sentAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }

  async getRoomMessages(roomId: string, userId: string, page = 1) {
    const room = await this.prisma.chatRoom.findUnique({ where: { id: roomId } });
    if (!room) throw new NotFoundException('Room not found');
    if (room.residentId !== userId && room.securityId !== userId) {
      throw new ForbiddenException('Not a member of this room');
    }
    const skip = (page - 1) * 20;
    return this.prisma.chatMessage.findMany({
      where: { roomId },
      orderBy: { sentAt: 'desc' },
      take: 20,
      skip,
    });
  }

  async saveMessage(roomId: string, senderId: string, body: string) {
    const [message] = await Promise.all([
      this.prisma.chatMessage.create({
        data: { roomId, senderId, body },
      }),
      this.prisma.chatRoom.update({
        where: { id: roomId },
        data: { lastMessageAt: new Date() },
      }),
    ]);
    return message;
  }

  async markRead(roomId: string, userId: string) {
    return this.prisma.chatMessage.updateMany({
      where: { roomId, senderId: { not: userId }, isRead: false },
      data: { isRead: true },
    });
  }

  async getRoomById(roomId: string) {
    return this.prisma.chatRoom.findUnique({ where: { id: roomId } });
  }
}
