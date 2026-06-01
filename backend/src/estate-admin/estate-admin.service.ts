import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Role, ResidentStatus } from '@prisma/client';
import { CreateBlockDto } from './dto/create-block.dto';
import { CreateHouseDto } from './dto/create-house.dto';

@Injectable()
export class EstateAdminService {
  constructor(private prisma: PrismaService) {}

  async getAdminEstateId(userId: string): Promise<string> {
    const eu = await this.prisma.estateUser.findFirst({
      where: { userId, role: { in: [Role.ESTATE_ADMIN, Role.SUPER_ADMIN] } },
    });
    if (!eu) throw new ForbiddenException('Not linked to an estate as admin');
    return eu.estateId;
  }

  async getStats(estateId: string) {
    const [totalResidents, pendingResidents, totalHouses, occupiedHouses, totalAnnouncements, upcomingEvents] =
      await Promise.all([
        this.prisma.residentProfile.count({ where: { estateId, status: ResidentStatus.APPROVED } }),
        this.prisma.residentProfile.count({ where: { estateId, status: ResidentStatus.PENDING } }),
        this.prisma.house.count({ where: { estateId } }),
        this.prisma.house.count({ where: { estateId, isOccupied: true } }),
        this.prisma.announcement.count({ where: { estateId } }),
        this.prisma.event.count({ where: { estateId, startAt: { gte: new Date() } } }),
      ]);
    return { totalResidents, pendingResidents, totalHouses, occupiedHouses, totalAnnouncements, upcomingEvents };
  }

  async getResidents(estateId: string, status?: string) {
    const where: any = { estateId };
    if (status) where.status = status;
    return this.prisma.residentProfile.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, phone: true } },
        house: { include: { block: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateResidentStatus(profileId: string, status: ResidentStatus, estateId: string) {
    const profile = await this.prisma.residentProfile.findFirst({ where: { id: profileId, estateId } });
    if (!profile) throw new NotFoundException('Resident not found');
    return this.prisma.residentProfile.update({ where: { id: profileId }, data: { status } });
  }

  async assignHouse(profileId: string, houseId: string, estateId: string) {
    const profile = await this.prisma.residentProfile.findFirst({ where: { id: profileId, estateId } });
    if (!profile) throw new NotFoundException('Resident not found');

    const house = await this.prisma.house.findFirst({ where: { id: houseId, estateId } });
    if (!house) throw new NotFoundException('House not found');

    if (house.isOccupied) throw new BadRequestException('House is already occupied');

    if (profile.houseId) {
      await this.prisma.house.update({ where: { id: profile.houseId }, data: { isOccupied: false } });
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.residentProfile.update({ where: { id: profileId }, data: { houseId } }),
      this.prisma.house.update({ where: { id: houseId }, data: { isOccupied: true } }),
    ]);
    return updated;
  }

  async getBlocks(estateId: string) {
    return this.prisma.block.findMany({
      where: { estateId },
      include: { _count: { select: { houses: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async createBlock(estateId: string, dto: CreateBlockDto) {
    const existing = await this.prisma.block.findUnique({ where: { estateId_name: { estateId, name: dto.name } } });
    if (existing) throw new ConflictException('Block name already exists');
    return this.prisma.block.create({ data: { estateId, name: dto.name } });
  }

  async getHouses(estateId: string, blockId?: string) {
    const where: any = { estateId };
    if (blockId) where.blockId = blockId;
    return this.prisma.house.findMany({
      where,
      include: {
        block: true,
        residentProfile: { include: { user: { select: { email: true } } } },
      },
      orderBy: [{ block: { name: 'asc' } }, { houseNumber: 'asc' }],
    });
  }

  async createHouse(estateId: string, dto: CreateHouseDto) {
    return this.prisma.house.create({
      data: {
        estateId,
        blockId: dto.blockId,
        houseNumber: dto.houseNumber,
        unitType: dto.unitType as any,
      },
    });
  }

  async getVendors(estateId: string) {
    return this.prisma.vendor.findMany({
      where: { estateId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async setVendorStatus(vendorId: string, estateId: string, isActive: boolean) {
    const vendor = await this.prisma.vendor.findFirst({ where: { id: vendorId, estateId } });
    if (!vendor) throw new NotFoundException('Vendor not found');
    return this.prisma.vendor.update({ where: { id: vendorId }, data: { isActive } });
  }

  // ── Analytics ─────────────────────────────────────────────────────────────

  async getAnalyticsOverview(estateId: string) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalResidents,
      occupancyData,
      openMaintenance,
      pendingApprovals,
      revenueThisMonth,
      overdueInvoices,
    ] = await Promise.all([
      this.prisma.residentProfile.count({ where: { estateId, status: 'APPROVED' } }),
      this.prisma.house.aggregate({
        where: { estateId },
        _count: { _all: true },
      }),
      this.prisma.maintenanceRequest.count({
        where: { estateId, status: { in: ['SUBMITTED', 'IN_PROGRESS'] } },
      }),
      this.prisma.residentProfile.count({ where: { estateId, status: 'PENDING' } }),
      this.prisma.payment.aggregate({
        where: { invoice: { estateId }, createdAt: { gte: monthStart } },
        _sum: { amount: true },
      }),
      this.prisma.invoice.count({ where: { estateId, status: 'OVERDUE' } }),
    ]);

    const totalHouses = occupancyData._count._all;
    const occupiedHouses = await this.prisma.house.count({ where: { estateId, isOccupied: true } });
    const occupancyRate =
      totalHouses > 0 ? `${Math.round((occupiedHouses / totalHouses) * 100)}%` : '0%';

    return {
      totalResidents,
      occupancyRate,
      openMaintenanceRequests: openMaintenance,
      pendingApprovals,
      revenueThisMonth: revenueThisMonth._sum.amount || 0,
      overdueInvoices,
    };
  }

  async getResidentGrowth(estateId: string, months = 12) {
    const result = await this.prisma.$queryRaw<{ month: string; count: bigint }[]>`
      SELECT TO_CHAR(DATE_TRUNC('month', "createdAt"), 'YYYY-MM') AS month,
             COUNT(*) AS count
      FROM "ResidentProfile"
      WHERE "estateId" = ${estateId}
        AND "createdAt" >= NOW() - (${months} || ' months')::interval
      GROUP BY 1
      ORDER BY 1
    `;
    return result.map((r) => ({ month: r.month, count: Number(r.count) }));
  }

  async getFinanceAnalytics(estateId: string, months = 6) {
    const revenue = await this.prisma.$queryRaw<{ month: string; revenue: number }[]>`
      SELECT TO_CHAR(DATE_TRUNC('month', p."createdAt"), 'YYYY-MM') AS month,
             COALESCE(SUM(p.amount), 0) AS revenue
      FROM "Payment" p
      JOIN "Invoice" i ON p."invoiceId" = i.id
      WHERE i."estateId" = ${estateId}
        AND p."createdAt" >= NOW() - (${months} || ' months')::interval
      GROUP BY 1
      ORDER BY 1
    `;

    const invoiced = await this.prisma.$queryRaw<{ month: string; invoiced: number }[]>`
      SELECT TO_CHAR(DATE_TRUNC('month', "createdAt"), 'YYYY-MM') AS month,
             COALESCE(SUM(amount), 0) AS invoiced
      FROM "Invoice"
      WHERE "estateId" = ${estateId}
        AND "createdAt" >= NOW() - (${months} || ' months')::interval
      GROUP BY 1
      ORDER BY 1
    `;

    const monthMap: Record<string, { month: string; revenue: number; invoiced: number }> = {};
    revenue.forEach((r) => {
      monthMap[r.month] = { month: r.month, revenue: Number(r.revenue), invoiced: 0 };
    });
    invoiced.forEach((r) => {
      if (monthMap[r.month]) monthMap[r.month].invoiced = Number(r.invoiced);
      else monthMap[r.month] = { month: r.month, revenue: 0, invoiced: Number(r.invoiced) };
    });

    return Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));
  }

  async getMaintenanceAnalytics(estateId: string) {
    const rows = await this.prisma.maintenanceRequest.groupBy({
      by: ['status'],
      where: { estateId },
      _count: { _all: true },
    });
    const result: Record<string, number> = {};
    rows.forEach((r) => { result[r.status] = r._count._all; });
    return result;
  }

  async getVisitorAnalytics(estateId: string, days = 7) {
    const rows = await this.prisma.$queryRaw<{ day: string; count: bigint }[]>`
      SELECT TO_CHAR(DATE_TRUNC('day', "arrivedAt"), 'YYYY-MM-DD') AS day,
             COUNT(*) AS count
      FROM "Visitor"
      WHERE "estateId" = ${estateId}
        AND "arrivedAt" >= NOW() - (${days} || ' days')::interval
        AND "arrivedAt" IS NOT NULL
      GROUP BY 1
      ORDER BY 1
    `;
    return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
  }
}
