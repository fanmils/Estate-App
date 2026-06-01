import { Module } from '@nestjs/common';
import { BillingService } from './billing.service';
import { BillingAdminController, BillingResidentController } from './billing.controller';
import { PrismaModule } from '../common/prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PrismaModule, NotificationsModule],
  providers: [BillingService],
  controllers: [BillingAdminController, BillingResidentController],
  exports: [BillingService],
})
export class BillingModule {}
