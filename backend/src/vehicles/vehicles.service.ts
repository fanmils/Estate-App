import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';

@Injectable()
export class VehiclesService {
  constructor(private prisma: PrismaService) {}

  private async getProfile(userId: string, estateId: string) {
    const profile = await this.prisma.residentProfile.findUnique({
      where: { userId_estateId: { userId, estateId } },
    });
    if (!profile) throw new ForbiddenException('Not a resident of this estate');
    return profile;
  }

  async list(userId: string, estateId: string) {
    const profile = await this.getProfile(userId, estateId);
    return this.prisma.vehicle.findMany({
      where: { residentProfileId: profile.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(userId: string, estateId: string, dto: CreateVehicleDto) {
    const profile = await this.getProfile(userId, estateId);
    return this.prisma.vehicle.create({
      data: {
        residentProfileId: profile.id,
        plate: dto.plate,
        make: dto.make,
        model: dto.model,
        color: dto.color,
      },
    });
  }

  async remove(id: string, userId: string, estateId: string) {
    const profile = await this.getProfile(userId, estateId);
    const vehicle = await this.prisma.vehicle.findFirst({ where: { id, residentProfileId: profile.id } });
    if (!vehicle) throw new NotFoundException('Vehicle not found');
    await this.prisma.vehicle.delete({ where: { id } });
    return { message: 'Vehicle removed' };
  }
}
