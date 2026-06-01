import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './common/prisma/prisma.module';
import { CacheModule } from './common/cache/cache.module';
import { CloudinaryModule } from './common/cloudinary/cloudinary.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { SuperAdminModule } from './super-admin/super-admin.module';
import { EstatesModule } from './estates/estates.module';
import { EstateAdminModule } from './estate-admin/estate-admin.module';
import { ResidentsModule } from './residents/residents.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { EventsModule } from './events/events.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { VisitorsModule } from './visitors/visitors.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { MarketplaceModule } from './marketplace/marketplace.module';
import { RidesModule } from './rides/rides.module';
import { ChatModule } from './chat/chat.module';
import { NotificationsModule } from './notifications/notifications.module';
import { BillingModule } from './billing/billing.module';
import { EstateContextMiddleware } from './common/middleware/estate-context.middleware';
import { AppController, HealthController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),
    ScheduleModule.forRoot(),
    PrismaModule,
    CacheModule,
    CloudinaryModule,
    AuthModule,
    UsersModule,
    SuperAdminModule,
    EstatesModule,
    EstateAdminModule,
    ResidentsModule,
    AnnouncementsModule,
    EventsModule,
    MaintenanceModule,
    VisitorsModule,
    VehiclesModule,
    MarketplaceModule,
    RidesModule,
    ChatModule,
    NotificationsModule,
    BillingModule,
  ],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(EstateContextMiddleware).forRoutes('*');
  }
}
