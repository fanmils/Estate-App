import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { InvoiceStatus, Role } from '@prisma/client';
import { CreateInvoiceDto, BulkInvoiceDto } from './dto/create-invoice.dto';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto';
import { CreateLevyDto } from './dto/create-levy.dto';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);

  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  // ── Invoice (Admin) ──────────────────────────────────────────────────────

  async createInvoice(estateId: string, dto: CreateInvoiceDto) {
    const invoice = await this.prisma.invoice.create({
      data: {
        estateId,
        residentId: dto.residentId,
        houseId: dto.houseId,
        amount: dto.amount,
        description: dto.description,
        dueDate: new Date(dto.dueDate),
      },
    });

    const profile = await this.prisma.residentProfile.findUnique({
      where: { id: dto.residentId },
      include: { user: true },
    });

    if (profile?.user) {
      await this.notifications.notify(profile.user.id, 'INVOICE_CREATED', {
        title: 'New Invoice',
        body: `You have a new invoice of ₦${dto.amount.toLocaleString()} due on ${new Date(dto.dueDate).toLocaleDateString()}`,
        estateId,
        metadata: { invoiceId: invoice.id },
      });

      await this.notifications.sendEmail({
        to: profile.user.email,
        subject: 'New Invoice - Estate Manager',
        html: `<p>A new invoice of <b>₦${dto.amount.toLocaleString()}</b> has been generated for: ${dto.description}. Due: ${new Date(dto.dueDate).toLocaleDateString()}.</p>`,
        estateId,
      });
    }

    return invoice;
  }

  async createBulkInvoices(estateId: string, dto: BulkInvoiceDto) {
    let profiles: any[] = [];

    if (dto.applyToAll) {
      profiles = await this.prisma.residentProfile.findMany({
        where: { estateId, status: 'APPROVED' },
        include: { user: true, house: true },
      });
    } else if (dto.blockId) {
      profiles = await this.prisma.residentProfile.findMany({
        where: { estateId, status: 'APPROVED', house: { blockId: dto.blockId } },
        include: { user: true, house: true },
      });
    } else if (dto.residentIds?.length) {
      profiles = await this.prisma.residentProfile.findMany({
        where: { id: { in: dto.residentIds }, estateId },
        include: { user: true, house: true },
      });
    }

    const invoices = await Promise.all(
      profiles
        .filter((p) => p.houseId)
        .map((p) =>
          this.createInvoice(estateId, {
            residentId: p.id,
            houseId: p.houseId,
            amount: dto.amount,
            description: dto.description,
            dueDate: dto.dueDate,
          }),
        ),
    );

    return { created: invoices.length, invoices };
  }

  async getInvoices(estateId: string, status?: string, residentId?: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where: any = { estateId };
    if (status) where.status = status;
    if (residentId) where.residentId = residentId;

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { payments: true },
      }),
      this.prisma.invoice.count({ where }),
    ]);
    return { invoices, total, page, limit };
  }

  async cancelInvoice(id: string, estateId: string) {
    const invoice = await this.prisma.invoice.findFirst({ where: { id, estateId } });
    if (!invoice) throw new NotFoundException('Invoice not found');
    return this.prisma.invoice.update({ where: { id }, data: { status: InvoiceStatus.CANCELLED } });
  }

  // ── Payment (Admin) ──────────────────────────────────────────────────────

  async confirmPayment(invoiceId: string, estateId: string, dto: ConfirmPaymentDto) {
    const invoice = await this.prisma.invoice.findFirst({ where: { id: invoiceId, estateId } });
    if (!invoice) throw new NotFoundException('Invoice not found');

    const [payment] = await this.prisma.$transaction([
      this.prisma.payment.create({
        data: {
          invoiceId,
          residentId: invoice.residentId,
          amount: dto.amount,
          method: dto.method,
          reference: dto.reference,
        },
      }),
      this.prisma.invoice.update({
        where: { id: invoiceId },
        data: { status: InvoiceStatus.PAID, paidAt: new Date() },
      }),
    ]);

    const profile = await this.prisma.residentProfile.findUnique({
      where: { id: invoice.residentId },
      include: { user: true },
    });

    if (profile?.user) {
      await this.notifications.notify(profile.user.id, 'INVOICE_PAID', {
        title: 'Payment Confirmed',
        body: `Your payment of ₦${dto.amount.toLocaleString()} for invoice has been confirmed.`,
        estateId,
        metadata: { invoiceId, paymentId: payment.id },
      });

      await this.notifications.sendEmail({
        to: profile.user.email,
        subject: 'Payment Received - Estate Manager',
        html: `<p>Your payment of <b>₦${dto.amount.toLocaleString()}</b> has been confirmed. Reference: ${dto.reference || 'N/A'}.</p>`,
        estateId,
      });
    }

    return payment;
  }

  async getPayments(estateId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where: { invoice: { estateId } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { invoice: true },
      }),
      this.prisma.payment.count({ where: { invoice: { estateId } } }),
    ]);
    return { payments, total, page, limit };
  }

  // ── Resident ─────────────────────────────────────────────────────────────

  async getMyInvoices(userId: string, estateId: string) {
    const profile = await this.prisma.residentProfile.findUnique({
      where: { userId_estateId: { userId, estateId } },
    });
    if (!profile) throw new ForbiddenException('Not a resident of this estate');

    return this.prisma.invoice.findMany({
      where: { residentId: profile.id, estateId },
      orderBy: { createdAt: 'desc' },
      include: { payments: true },
    });
  }

  async getMyInvoiceById(invoiceId: string, userId: string, estateId: string) {
    const profile = await this.prisma.residentProfile.findUnique({
      where: { userId_estateId: { userId, estateId } },
    });
    if (!profile) throw new ForbiddenException('Not a resident of this estate');

    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, residentId: profile.id, estateId },
      include: { payments: true },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    return invoice;
  }

  async getMyPayments(userId: string, estateId: string) {
    const profile = await this.prisma.residentProfile.findUnique({
      where: { userId_estateId: { userId, estateId } },
    });
    if (!profile) throw new ForbiddenException('Not a resident of this estate');

    return this.prisma.payment.findMany({
      where: { residentId: profile.id, invoice: { estateId } },
      orderBy: { createdAt: 'desc' },
      include: { invoice: { select: { description: true, status: true } } },
    });
  }

  // ── Levies ───────────────────────────────────────────────────────────────

  async createLevy(estateId: string, dto: CreateLevyDto) {
    return this.prisma.levy.create({
      data: { estateId, ...dto, appliesTo: dto.appliesTo || 'ALL', isActive: dto.isActive ?? true },
    });
  }

  async getLevies(estateId: string) {
    return this.prisma.levy.findMany({ where: { estateId }, orderBy: { createdAt: 'desc' } });
  }

  async updateLevy(id: string, estateId: string, dto: Partial<CreateLevyDto>) {
    const levy = await this.prisma.levy.findFirst({ where: { id, estateId } });
    if (!levy) throw new NotFoundException('Levy not found');
    return this.prisma.levy.update({ where: { id }, data: dto });
  }

  async deleteLevy(id: string, estateId: string) {
    const levy = await this.prisma.levy.findFirst({ where: { id, estateId } });
    if (!levy) throw new NotFoundException('Levy not found');
    return this.prisma.levy.update({ where: { id }, data: { isActive: false } });
  }

  // ── Overdue Cron ─────────────────────────────────────────────────────────

  @Cron('0 8 * * *')
  async checkOverdueInvoices() {
    this.logger.log('Running overdue invoice check...');
    const overdue = await this.prisma.invoice.findMany({
      where: { status: InvoiceStatus.PENDING, dueDate: { lt: new Date() } },
    });

    for (const invoice of overdue) {
      await this.prisma.invoice.update({
        where: { id: invoice.id },
        data: { status: InvoiceStatus.OVERDUE },
      });

      const profile = await this.prisma.residentProfile.findUnique({
        where: { id: invoice.residentId },
        include: { user: true },
      });

      if (profile?.user) {
        await this.notifications.notify(profile.user.id, 'INVOICE_OVERDUE', {
          title: 'Invoice Overdue',
          body: `Your invoice of ₦${invoice.amount.toLocaleString()} (${invoice.description}) is now overdue.`,
          estateId: invoice.estateId,
          metadata: { invoiceId: invoice.id },
        });
      }
    }

    this.logger.log(`Marked ${overdue.length} invoice(s) as OVERDUE`);
  }
}
