import { Injectable, NestMiddleware, NotFoundException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EstateContextMiddleware implements NestMiddleware {
  constructor(private prisma: PrismaService) {}

  async use(req: Request & { estateId?: string; estate?: any }, res: Response, next: NextFunction) {
    const hostWithoutPort = (req.headers.host || '').split(':')[0];
    const baseDomain = (process.env.BASE_DOMAIN || '').toLowerCase();

    // Derive subdomain relative to the configured base domain
    let subdomain: string | null = null;
    if (baseDomain && hostWithoutPort.endsWith(`.${baseDomain}`)) {
      const candidate = hostWithoutPort.slice(0, -(baseDomain.length + 1));
      // Reject nested subdomains (e.g. a.b.base) and reserved names
      if (candidate && !candidate.includes('.') && !['www', 'api', 'app', 'mail', 'smtp'].includes(candidate)) {
        subdomain = candidate;
      }
    } else if (!baseDomain) {
      // Fallback only when BASE_DOMAIN is not configured (e.g. local dev)
      const parts = hostWithoutPort.split('.');
      if (parts.length > 2) {
        const candidate = parts[0];
        if (!['www', 'api', 'app', 'mail', 'smtp'].includes(candidate)) {
          subdomain = candidate;
        }
      }
    }

    if (!subdomain) return next();

    const estate = await this.prisma.estate.findUnique({
      where: { subdomain, isActive: true },
    });

    if (!estate) throw new NotFoundException(`Estate "${subdomain}" not found or inactive`);

    req.estateId = estate.id;
    req.estate = estate;
    next();
  }
}
