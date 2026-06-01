import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Role } from '@prisma/client';
import { CreateVisitorDto } from './dto/create-visitor.dto';

@Injectable()
export class VisitorsService {
  constructor(private prisma: PrismaService) {}

  async list(userId: string, userRole: string, estateId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where: any = { estateId };

    if (userRole === Role.RESIDENT) {
      const profile = await this.prisma.residentProfile.findUnique({
        where: { userId_estateId: { userId, estateId } },
      });
      if (!profile) return { visitors: [], total: 0, page, limit };
      where.residentProfileId = profile.id;
    }

    const [visitors, total] = await Promise.all([
      this.prisma.visitor.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
      this.prisma.visitor.count({ where }),
    ]);
    return { visitors, total, page, limit };
  }

  async create(userId: string, estateId: string, dto: CreateVisitorDto) {
    const profile = await this.prisma.residentProfile.findUnique({
      where: { userId_estateId: { userId, estateId } },
    });
    if (!profile) throw new ForbiddenException('Not a resident of this estate');

    return this.prisma.visitor.create({
      data: {
        estateId,
        residentProfileId: profile.id,
        name: dto.name,
        phone: dto.phone,
        purpose: dto.purpose,
        vehiclePlate: dto.vehiclePlate,
        preRegistered: dto.preRegistered ?? true,
        expectedAt: dto.expectedAt ? new Date(dto.expectedAt) : undefined,
      },
    });
  }

  async logArrival(id: string, estateId: string, confirmedById: string) {
    const visitor = await this.prisma.visitor.findFirst({ where: { id, estateId } });
    if (!visitor) throw new NotFoundException('Visitor not found');
    return this.prisma.visitor.update({
      where: { id },
      data: { arrivedAt: new Date(), confirmedById },
    });
  }

  async logDeparture(id: string, estateId: string) {
    const visitor = await this.prisma.visitor.findFirst({ where: { id, estateId } });
    if (!visitor) throw new NotFoundException('Visitor not found');
    return this.prisma.visitor.update({ where: { id }, data: { departedAt: new Date() } });
  }
}
