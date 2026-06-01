import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CacheService } from '../common/cache/cache.service';
import { Role } from '@prisma/client';
import { CreateEstateDto } from './dto/create-estate.dto';
import { UpdateBrandingDto } from './dto/update-branding.dto';

@Injectable()
export class SuperAdminService {
  constructor(
    private prisma: PrismaService,
    private cache: CacheService,
  ) {}

  async createEstate(dto: CreateEstateDto, actorId: string) {
    const subdomain = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');

    const estate = await this.prisma.estate.create({
      data: {
        name: dto.name,
        subdomain,
        primaryColor: dto.primaryColor,
        secondaryColor: dto.secondaryColor,
      },
    });

    await this.prisma.auditLog.create({
      data: { userId: actorId, estateId: estate.id, action: 'ESTATE_CREATED', metadata: { name: dto.name } },
    });

    return estate;
  }

  async getAllEstates(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [estates, total] = await Promise.all([
      this.prisma.estate.findMany({
        skip,
        take: limit,
        include: { _count: { select: { estateUsers: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.estate.count(),
    ]);
    return { estates, total, page, limit };
  }

  async getEstateById(id: string) {
    const estate = await this.prisma.estate.findUnique({
      where: { id },
      include: { _count: { select: { estateUsers: true } } },
    });
    if (!estate) throw new NotFoundException('Estate not found');
    return estate;
  }

  async updateBranding(estateId: string, dto: UpdateBrandingDto, logoUrl?: string, actorId?: string) {
    const estate = await this.prisma.estate.update({
      where: { id: estateId },
      data: {
        ...(dto.primaryColor && { primaryColor: dto.primaryColor }),
        ...(dto.secondaryColor && { secondaryColor: dto.secondaryColor }),
        ...(logoUrl && { logoUrl }),
      },
    });

    // Bust the branding cache so the next request gets fresh data
    await this.cache.del(`branding:${estate.subdomain}`);

    if (actorId) {
      await this.prisma.auditLog.create({
        data: { userId: actorId, estateId, action: 'BRANDING_UPDATED' },
      });
    }

    return estate;
  }

  async toggleFeatures(estateId: string, features: Record<string, boolean>, actorId: string) {
    const existing = await this.getEstateById(estateId);
    const merged = { ...(existing.featuresEnabled as object), ...features };
    const estate = await this.prisma.estate.update({
      where: { id: estateId },
      data: { featuresEnabled: merged },
    });

    await this.prisma.auditLog.create({
      data: { userId: actorId, estateId, action: 'FEATURES_UPDATED', metadata: features },
    });

    return estate;
  }

  async setEstateStatus(estateId: string, isActive: boolean, actorId: string) {
    const estate = await this.prisma.estate.update({
      where: { id: estateId },
      data: { isActive },
    });

    await this.prisma.auditLog.create({
      data: { userId: actorId, estateId, action: isActive ? 'ESTATE_ACTIVATED' : 'ESTATE_DEACTIVATED' },
    });

    return estate;
  }

  async getAuditLogs(page = 1, limit = 50) {
    const skip = (page - 1) * limit;
    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        skip,
        take: limit,
        include: { user: { select: { email: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count(),
    ]);
    return { logs, total, page, limit };
  }

  async addEstateAdmin(estateId: string, email: string, actorId: string, providedTempPassword?: string) {
    const estate = await this.prisma.estate.findUnique({ where: { id: estateId } });
    if (!estate) throw new NotFoundException('Estate not found');

    const bcrypt = await import('bcrypt');
    const tempPassword = providedTempPassword || this.generateTempPassword();

    let user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          passwordHash: await bcrypt.hash(tempPassword, 12),
          role: Role.ESTATE_ADMIN,
          isEmailVerified: true,
          mustChangePassword: true,
        },
      });
    } else {
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          role: Role.ESTATE_ADMIN,
          passwordHash: await bcrypt.hash(tempPassword, 12),
          mustChangePassword: true,
        },
      });
    }

    const existing = await this.prisma.estateUser.findUnique({
      where: { userId_estateId: { userId: user.id, estateId } },
    });
    if (existing) throw new ConflictException('User is already linked to this estate');

    await this.prisma.estateUser.create({
      data: { userId: user.id, estateId, role: Role.ESTATE_ADMIN },
    });

    await this.prisma.auditLog.create({
      data: { userId: actorId, estateId, action: 'ESTATE_ADMIN_ADDED', metadata: { email } },
    });

    return { message: 'Estate admin added', userId: user.id, tempPassword };
  }

  private generateTempPassword(): string {
    const upper = 'ABCDEFGHJKMNPQRSTUVWXYZ';
    const lower = 'abcdefghjkmnpqrstuvwxyz';
    const digits = '23456789';
    const special = '!@#$%';
    const all = upper + lower + digits + special;
    const rand = (set: string) => set[Math.floor(Math.random() * set.length)];
    const core = Array.from({ length: 8 }, () => rand(all)).join('');
    return rand(upper) + rand(digits) + rand(special) + core;
  }

  async getBrandingBySubdomain(subdomain: string) {
    const estate = await this.prisma.estate.findUnique({
      where: { subdomain, isActive: true },
      select: { name: true, logoUrl: true, primaryColor: true, secondaryColor: true },
    });
    if (!estate) throw new NotFoundException('Estate not found');
    return estate;
  }
}
