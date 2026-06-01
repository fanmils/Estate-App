import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { RideStatus } from '@prisma/client';
import { RequestRideDto } from './dto/request-ride.dto';

@Injectable()
export class RidesService {
  constructor(private prisma: PrismaService) {}

  private async getEstateFeatures(estateId: string) {
    const estate = await this.prisma.estate.findUnique({ where: { id: estateId } });
    if (!estate) throw new NotFoundException('Estate not found');
    const features = (estate.featuresEnabled as Record<string, any>) || {};
    return { estate, features };
  }

  async requestRide(userId: string, estateId: string, dto: RequestRideDto) {
    const { features } = await this.getEstateFeatures(estateId);
    const ridesFeature = features.rides || {};

    if (ridesFeature.enabled === false) {
      throw new ForbiddenException('Ride feature is not enabled for this estate');
    }

    if (ridesFeature.mode === 'redirect') {
      const redirectUrl = ridesFeature.redirectUrl || '';
      return { mode: 'redirect', redirectUrl };
    }

    return this.prisma.rideRequest.create({
      data: { estateId, residentId: userId, ...dto },
    });
  }

  async getMyRides(userId: string, estateId: string) {
    return this.prisma.rideRequest.findMany({
      where: { residentId: userId, estateId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateRideStatus(rideId: string, estateId: string, status: RideStatus) {
    const ride = await this.prisma.rideRequest.findFirst({ where: { id: rideId, estateId } });
    if (!ride) throw new NotFoundException('Ride request not found');
    return this.prisma.rideRequest.update({ where: { id: rideId }, data: { status } });
  }

  async getRideReport(estateId: string) {
    const rides = await this.prisma.rideRequest.findMany({
      where: { estateId },
      orderBy: { createdAt: 'desc' },
    });

    const byDay: Record<string, number> = {};
    const routeCounts: Record<string, number> = {};

    for (const ride of rides) {
      const day = ride.createdAt.toISOString().split('T')[0];
      byDay[day] = (byDay[day] || 0) + 1;
      const route = `${ride.pickupLocation} → ${ride.dropoffLocation}`;
      routeCounts[route] = (routeCounts[route] || 0) + 1;
    }

    const popularRoutes = Object.entries(routeCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([route, count]) => ({ route, count }));

    return { totalRides: rides.length, byDay, popularRoutes };
  }
}
