import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';

@Injectable()
export class AnnouncementsService {
  constructor(private prisma: PrismaService) {}

  async list(estateId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [announcements, total] = await Promise.all([
      this.prisma.announcement.findMany({
        where: { estateId },
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.announcement.count({ where: { estateId } }),
    ]);
    return { announcements, total, page, limit };
  }

  async create(estateId: string, authorId: string, dto: CreateAnnouncementDto) {
    return this.prisma.announcement.create({
      data: { estateId, authorId, title: dto.title, body: dto.body, isPinned: dto.isPinned ?? false },
    });
  }

  async update(id: string, estateId: string, dto: Partial<CreateAnnouncementDto>) {
    const ann = await this.prisma.announcement.findFirst({ where: { id, estateId } });
    if (!ann) throw new NotFoundException('Announcement not found');
    return this.prisma.announcement.update({
      where: { id },
      data: { ...dto },
    });
  }

  async remove(id: string, estateId: string) {
    const ann = await this.prisma.announcement.findFirst({ where: { id, estateId } });
    if (!ann) throw new NotFoundException('Announcement not found');
    await this.prisma.announcement.delete({ where: { id } });
    return { message: 'Deleted' };
  }
}
