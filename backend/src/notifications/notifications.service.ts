import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

const ALWAYS_ON_TYPES = ['AUTH_NEW_DEVICE', 'AUTH_PASSWORD_CHANGED', 'AUTH_ACCOUNT_LOCKED', 'TWO_FA_OTP'];

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private prisma: PrismaService) {}

  async sendEmail(options: { to: string; subject: string; html: string; estateId?: string }) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || apiKey === 're_xxxx') {
      this.logger.log(`[DEV] Email to ${options.to}: ${options.subject}`);
      return;
    }
    try {
      const { Resend } = await import('resend');
      const resend = new Resend(apiKey);
      await resend.emails.send({
        from: process.env.EMAIL_FROM || 'noreply@yourdomain.com',
        to: options.to,
        subject: options.subject,
        html: options.html,
      });
    } catch (err) {
      this.logger.error('Email send failed', err);
    }
  }

  async notify(
    userId: string,
    type: string,
    data: { title: string; body: string; estateId?: string; metadata?: any },
  ) {
    const { title, body, estateId, metadata } = data;
    const isAlwaysOn = ALWAYS_ON_TYPES.includes(type);

    if (estateId && !isAlwaysOn) {
      const estateConfig = await this.prisma.estateNotificationConfig.findUnique({
        where: { estateId_category: { estateId, category: type } },
      });
      if (estateConfig && !estateConfig.enabled) return;
    }

    if (!isAlwaysOn) {
      const pref = await this.prisma.notificationPreference.findUnique({
        where: {
          userId_estateId_category_channel: {
            userId,
            estateId: estateId || '',
            category: type,
            channel: 'IN_APP',
          },
        },
      });
      if (pref && !pref.enabled) return;
    }

    await this.prisma.notification.create({
      data: { userId, estateId, type, title, body, metadata },
    });
  }

  async getNotifications(userId: string, page = 1) {
    const take = 20;
    const skip = (page - 1) * take;
    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }],
        take,
        skip,
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);
    return { items, total, page };
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({ where: { userId, isRead: false } });
    return { count };
  }

  async markRead(notificationId: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true },
    });
  }

  async markAllRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  async getPreferences(userId: string, estateId: string) {
    return this.prisma.notificationPreference.findMany({
      where: { userId, estateId },
    });
  }

  async upsertPreferences(
    userId: string,
    estateId: string,
    prefs: { category: string; channel: string; enabled: boolean }[],
  ) {
    return Promise.all(
      prefs.map((p) =>
        this.prisma.notificationPreference.upsert({
          where: {
            userId_estateId_category_channel: {
              userId,
              estateId,
              category: p.category,
              channel: p.channel as any,
            },
          },
          create: { userId, estateId, category: p.category, channel: p.channel as any, enabled: p.enabled },
          update: { enabled: p.enabled },
        }),
      ),
    );
  }

  async getEstateConfig(estateId: string) {
    return this.prisma.estateNotificationConfig.findMany({ where: { estateId } });
  }

  async upsertEstateConfig(estateId: string, category: string, enabled: boolean) {
    return this.prisma.estateNotificationConfig.upsert({
      where: { estateId_category: { estateId, category } },
      create: { estateId, category, enabled },
      update: { enabled },
    });
  }
}
