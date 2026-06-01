import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Role } from '@prisma/client';
import { SuperAdminService } from './super-admin.service';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateEstateDto } from './dto/create-estate.dto';
import { UpdateBrandingDto } from './dto/update-branding.dto';
import { AddAdminDto } from '../estate-admin/dto/add-admin.dto';

@Controller('super-admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
export class SuperAdminController {
  constructor(
    private service: SuperAdminService,
    private cloudinary: CloudinaryService,
  ) {}

  @Post('estates')
  createEstate(@Body() dto: CreateEstateDto, @CurrentUser() user: any) {
    return this.service.createEstate(dto, user.id);
  }

  @Get('estates')
  getAllEstates(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.service.getAllEstates(page, limit);
  }

  @Get('estates/:id')
  getEstateById(@Param('id') id: string) {
    return this.service.getEstateById(id);
  }

  @Put('estates/:id/branding')
  @UseInterceptors(FileInterceptor('logo', { storage: memoryStorage() }))
  async updateBranding(
    @Param('id') id: string,
    @Body() dto: UpdateBrandingDto,
    @CurrentUser() user: any,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    let logoUrl: string | undefined;
    if (file?.buffer) {
      const result = await this.cloudinary.uploadBuffer(file.buffer, `logos/${id}`);
      logoUrl = result.url;
    }
    return this.service.updateBranding(id, dto, logoUrl, user.id);
  }

  @Put('estates/:id/features')
  toggleFeatures(
    @Param('id') id: string,
    @Body() features: Record<string, boolean>,
    @CurrentUser() user: any,
  ) {
    return this.service.toggleFeatures(id, features, user.id);
  }

  @Put('estates/:id/status')
  setStatus(
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
    @CurrentUser() user: any,
  ) {
    return this.service.setEstateStatus(id, isActive, user.id);
  }

  @Post('estates/:id/admins')
  addEstateAdmin(
    @Param('id') id: string,
    @Body() dto: AddAdminDto,
    @CurrentUser() user: any,
  ) {
    return this.service.addEstateAdmin(id, dto.email, user.id, dto.tempPassword);
  }

  @Get('audit-logs')
  getAuditLogs(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.service.getAuditLogs(page, limit);
  }
}
