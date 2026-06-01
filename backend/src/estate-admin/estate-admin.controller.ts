import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role, ResidentStatus } from '@prisma/client';
import { EstateAdminService } from './estate-admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateBlockDto } from './dto/create-block.dto';
import { CreateHouseDto } from './dto/create-house.dto';

@Controller('estate-admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
export class EstateAdminController {
  constructor(private service: EstateAdminService) {}

  private async estateId(user: any, queryEstateId?: string): Promise<string> {
    return queryEstateId || this.service.getAdminEstateId(user.id);
  }

  @Get('stats')
  async getStats(@CurrentUser() user: any, @Query('estateId') qEid?: string) {
    const eid = await this.estateId(user, qEid);
    return this.service.getStats(eid);
  }

  @Get('residents')
  async getResidents(
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
    @Query('status') status?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.getResidents(eid, status);
  }

  @Put('residents/:id/status')
  async updateResidentStatus(
    @Param('id') id: string,
    @Body('status') status: ResidentStatus,
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.updateResidentStatus(id, status, eid);
  }

  @Put('residents/:id/assign-house')
  async assignHouse(
    @Param('id') id: string,
    @Body('houseId') houseId: string,
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.assignHouse(id, houseId, eid);
  }

  @Get('blocks')
  async getBlocks(@CurrentUser() user: any, @Query('estateId') qEid?: string) {
    const eid = await this.estateId(user, qEid);
    return this.service.getBlocks(eid);
  }

  @Post('blocks')
  async createBlock(
    @Body() dto: CreateBlockDto,
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.createBlock(eid, dto);
  }

  @Get('houses')
  async getHouses(
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
    @Query('blockId') blockId?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.getHouses(eid, blockId);
  }

  @Post('houses')
  async createHouse(
    @Body() dto: CreateHouseDto,
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.createHouse(eid, dto);
  }

  @Get('vendors')
  async getVendors(@CurrentUser() user: any, @Query('estateId') qEid?: string) {
    const eid = await this.estateId(user, qEid);
    return this.service.getVendors(eid);
  }

  @Put('vendors/:id/approve')
  async approveVendor(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.setVendorStatus(id, eid, true);
  }

  @Put('vendors/:id/suspend')
  async suspendVendor(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.setVendorStatus(id, eid, false);
  }

  // ── Analytics ─────────────────────────────────────────────────────────────

  @Get('analytics/overview')
  async analyticsOverview(@CurrentUser() user: any, @Query('estateId') qEid?: string) {
    const eid = await this.estateId(user, qEid);
    return this.service.getAnalyticsOverview(eid);
  }

  @Get('analytics/residents')
  async analyticsResidents(
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
    @Query('months') months?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.getResidentGrowth(eid, months ? +months : 12);
  }

  @Get('analytics/finance')
  async analyticsFinance(
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
    @Query('months') months?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.getFinanceAnalytics(eid, months ? +months : 6);
  }

  @Get('analytics/maintenance')
  async analyticsMaintenance(@CurrentUser() user: any, @Query('estateId') qEid?: string) {
    const eid = await this.estateId(user, qEid);
    return this.service.getMaintenanceAnalytics(eid);
  }

  @Get('analytics/visitors')
  async analyticsVisitors(
    @CurrentUser() user: any,
    @Query('estateId') qEid?: string,
    @Query('days') days?: string,
  ) {
    const eid = await this.estateId(user, qEid);
    return this.service.getVisitorAnalytics(eid, days ? +days : 7);
  }
}
