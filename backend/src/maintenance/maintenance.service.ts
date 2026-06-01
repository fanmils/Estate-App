import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { MaintenanceStatus, Role } from '@prisma/client';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';

@Injectable()
export class MaintenanceService {
  constructor(private prisma: PrismaService) {}

  async list(userId: string, userRole: string, estateId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where: any = { estateId };

    if (userRole === Role.RESIDENT) {
      const profile = await this.prisma.residentProfile.findUnique({
        where: { userId_estateId: { userId, estateId } },
      });
      if (!profile) return { requests: [], total: 0, page, limit };
      where.residentId = profile.id;
    }

    const [requests, total] = await Promise.all([
      this.prisma.maintenanceRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.maintenanceRequest.count({ where }),
    ]);
    return { requests, total, page, limit };
  }

  async create(userId: string, estateId: string, dto: CreateMaintenanceDto) {
    const profile = await this.prisma.residentProfile.findUnique({
      where: { userId_estateId: { userId, estateId } },
    });
    if (!profile) throw new ForbiddenException('Not a resident of this estate');
    if (!profile.houseId) throw new ForbiddenException('No house assigned yet');

    return this.prisma.maintenanceRequest.create({
      data: {
        estateId,
        residentId: profile.id,
        houseId: profile.houseId,
        title: dto.title,
        description: dto.description,
        photos: dto.photos || [],
      },
    });
  }

  async updateStatus(id: string, estateId: string, status: MaintenanceStatus, assignedTo?: string) {
    const req = await this.prisma.maintenanceRequest.findFirst({ where: { id, estateId } });
    if (!req) throw new NotFoundException('Maintenance request not found');
    return this.prisma.maintenanceRequest.update({
      where: { id },
      data: { status, ...(assignedTo && { assignedTo }) },
    });
  }
}
