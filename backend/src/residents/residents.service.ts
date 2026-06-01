import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { JoinEstateDto } from './dto/join-estate.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ResidentsService {
  constructor(private prisma: PrismaService) {}

  async getMyProfile(userId: string) {
    const profiles = await this.prisma.residentProfile.findMany({
      where: { userId },
      include: {
        house: { include: { block: true } },
        vehicles: true,
        parkingSpace: true,
      },
    });

    const estateUsers = await this.prisma.estateUser.findMany({
      where: { userId },
      include: { estate: { select: { id: true, name: true, subdomain: true, primaryColor: true } } },
    });

    return { profiles, estates: estateUsers.map((eu) => ({ ...eu.estate, role: eu.role })) };
  }

  async joinEstate(userId: string, dto: JoinEstateDto) {
    const estate = await this.prisma.estate.findUnique({ where: { id: dto.estateId, isActive: true } });
    if (!estate) throw new NotFoundException('Estate not found');

    const existing = await this.prisma.residentProfile.findUnique({
      where: { userId_estateId: { userId, estateId: dto.estateId } },
    });
    if (existing) throw new ConflictException('Already joined this estate');

    // Link user to estate
    await this.prisma.estateUser.upsert({
      where: { userId_estateId: { userId, estateId: dto.estateId } },
      create: { userId, estateId: dto.estateId, role: 'RESIDENT' },
      update: {},
    });

    // Find or create house if houseNumber provided
    let houseId: string | undefined;
    if (dto.houseNumber) {
      let house = await this.prisma.house.findFirst({
        where: { estateId: dto.estateId, houseNumber: dto.houseNumber, blockId: dto.blockId || null },
      });
      if (!house) {
        house = await this.prisma.house.create({
          data: { estateId: dto.estateId, houseNumber: dto.houseNumber, blockId: dto.blockId },
        });
      } else if (house.isOccupied) {
        throw new BadRequestException('That house is already occupied');
      }
      houseId = house.id;
    }

    const profile = await this.prisma.residentProfile.create({
      data: {
        userId,
        estateId: dto.estateId,
        houseId,
        occupancyType: dto.occupancyType as any,
        numberOfOccupants: dto.numberOfOccupants || 1,
      },
    });

    if (houseId) {
      await this.prisma.house.update({ where: { id: houseId }, data: { isOccupied: true } });
    }

    return profile;
  }

  async updateProfile(userId: string, estateId: string, dto: UpdateProfileDto) {
    const profile = await this.prisma.residentProfile.findUnique({
      where: { userId_estateId: { userId, estateId } },
    });
    if (!profile) throw new NotFoundException('Profile not found');

    return this.prisma.residentProfile.update({
      where: { id: profile.id },
      data: {
        ...(dto.occupancyType && { occupancyType: dto.occupancyType as any }),
        ...(dto.numberOfOccupants && { numberOfOccupants: dto.numberOfOccupants }),
        ...(dto.moveInDate && { moveInDate: new Date(dto.moveInDate) }),
      },
    });
  }
}
