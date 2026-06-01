import { Module } from '@nestjs/common';
import { EstatesController } from './estates.controller';
import { SuperAdminModule } from '../super-admin/super-admin.module';

@Module({
  imports: [SuperAdminModule],
  controllers: [EstatesController],
})
export class EstatesModule {}
