import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  DefaultValuePipe,
  ParseIntPipe,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Role, MaintenanceStatus } from '@prisma/client';
import { MaintenanceService } from './maintenance.service';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';

@Controller('maintenance')
@UseGuards(JwtAuthGuard)
export class MaintenanceController {
  constructor(
    private service: MaintenanceService,
    private cloudinary: CloudinaryService,
  ) {}

  @Get()
  list(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.service.list(user.id, user.role, estateId, page, limit);
  }

  @Post()
  @UseInterceptors(FilesInterceptor('photos', 5, { storage: memoryStorage() }))
  async create(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Body() dto: CreateMaintenanceDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    if (files && files.length > 0) {
      const uploads = await this.cloudinary.uploadMultiple(files, `maintenance/${estateId}`);
      dto.photos = uploads.map((u) => u.url);
    }
    return this.service.create(user.id, estateId, dto);
  }

  @Put(':id/status')
  @UseGuards(RolesGuard)
  @Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
  updateStatus(
    @Param('id') id: string,
    @Query('estateId') estateId: string,
    @Body('status') status: MaintenanceStatus,
    @Body('assignedTo') assignedTo?: string,
  ) {
    return this.service.updateStatus(id, estateId, status, assignedTo);
  }
}
