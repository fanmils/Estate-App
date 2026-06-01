import { Controller, Get, Param } from '@nestjs/common';
import { SuperAdminService } from '../super-admin/super-admin.service';
import { CacheService } from '../common/cache/cache.service';

@Controller('estates')
export class EstatesController {
  constructor(
    private superAdminService: SuperAdminService,
    private cache: CacheService,
  ) {}

  @Get('branding/:subdomain')
  async getBranding(@Param('subdomain') subdomain: string) {
    const key = `branding:${subdomain}`;
    const cached = await this.cache.get(key);
    if (cached) return cached;

    const branding = await this.superAdminService.getBrandingBySubdomain(subdomain);
    await this.cache.set(key, branding, 3600); // cache 1 hour
    return branding;
  }
}
