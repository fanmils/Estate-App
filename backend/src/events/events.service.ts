import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  async list(estateId: string, upcoming = false, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where: any = { estateId };
    if (upcoming) where.startAt = { gte: new Date() };
    const [events, total] = await Promise.all([
      this.prisma.event.findMany({ where, orderBy: { startAt: 'asc' }, skip, take: limit }),
      this.prisma.event.count({ where }),
    ]);
    return { events, total, page, limit };
  }

  async create(estateId: string, authorId: string, dto: CreateEventDto) {
    return this.prisma.event.create({
      data: {
        estateId,
        authorId,
        title: dto.title,
        description: dto.description,
        location: dto.location,
        startAt: new Date(dto.startAt),
        endAt: dto.endAt ? new Date(dto.endAt) : undefined,
      },
    });
  }

  async update(id: string, estateId: string, dto: Partial<CreateEventDto>) {
    const ev = await this.prisma.event.findFirst({ where: { id, estateId } });
    if (!ev) throw new NotFoundException('Event not found');
    return this.prisma.event.update({
      where: { id },
      data: {
        ...(dto.title && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.location !== undefined && { location: dto.location }),
        ...(dto.startAt && { startAt: new Date(dto.startAt) }),
        ...(dto.endAt && { endAt: new Date(dto.endAt) }),
      },
    });
  }

  async remove(id: string, estateId: string) {
    const ev = await this.prisma.event.findFirst({ where: { id, estateId } });
    if (!ev) throw new NotFoundException('Event not found');
    await this.prisma.event.delete({ where: { id } });
    return { message: 'Deleted' };
  }
}
