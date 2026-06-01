import { Module } from '@nestjs/common';
import { EstateAdminController } from './estate-admin.controller';
import { EstateAdminService } from './estate-admin.service';

@Module({
  controllers: [EstateAdminController],
  providers: [EstateAdminService],
  exports: [EstateAdminService],
})
export class EstateAdminModule {}
