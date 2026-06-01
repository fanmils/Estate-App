import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { BillingService } from './billing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateInvoiceDto, BulkInvoiceDto } from './dto/create-invoice.dto';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto';
import { CreateLevyDto } from './dto/create-levy.dto';

// ── Admin routes ─────────────────────────────────────────────────────────────

@Controller('estate-admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ESTATE_ADMIN, Role.SUPER_ADMIN)
export class BillingAdminController {
  constructor(private service: BillingService) {}

  @Post('invoices')
  createInvoice(@Body() dto: CreateInvoiceDto, @Query('estateId') estateId: string) {
    return this.service.createInvoice(estateId, dto);
  }

  @Post('invoices/bulk')
  createBulkInvoices(@Body() dto: BulkInvoiceDto, @Query('estateId') estateId: string) {
    return this.service.createBulkInvoices(estateId, dto);
  }

  @Get('invoices')
  getInvoices(
    @Query('estateId') estateId: string,
    @Query('status') status?: string,
    @Query('residentId') residentId?: string,
    @Query('page') page?: string,
  ) {
    return this.service.getInvoices(estateId, status, residentId, page ? +page : 1);
  }

  @Put('invoices/:id/cancel')
  cancelInvoice(@Param('id') id: string, @Query('estateId') estateId: string) {
    return this.service.cancelInvoice(id, estateId);
  }

  @Post('payments/confirm/:invoiceId')
  confirmPayment(
    @Param('invoiceId') invoiceId: string,
    @Body() dto: ConfirmPaymentDto,
    @Query('estateId') estateId: string,
  ) {
    return this.service.confirmPayment(invoiceId, estateId, dto);
  }

  @Get('payments')
  getPayments(@Query('estateId') estateId: string, @Query('page') page?: string) {
    return this.service.getPayments(estateId, page ? +page : 1);
  }

  @Post('levies')
  createLevy(@Body() dto: CreateLevyDto, @Query('estateId') estateId: string) {
    return this.service.createLevy(estateId, dto);
  }

  @Get('levies')
  getLevies(@Query('estateId') estateId: string) {
    return this.service.getLevies(estateId);
  }

  @Put('levies/:id')
  updateLevy(@Param('id') id: string, @Body() dto: Partial<CreateLevyDto>, @Query('estateId') estateId: string) {
    return this.service.updateLevy(id, estateId, dto);
  }

  @Delete('levies/:id')
  deleteLevy(@Param('id') id: string, @Query('estateId') estateId: string) {
    return this.service.deleteLevy(id, estateId);
  }
}

// ── Resident routes ──────────────────────────────────────────────────────────

@Controller('billing')
@UseGuards(JwtAuthGuard)
export class BillingResidentController {
  constructor(private service: BillingService) {}

  @Get('me/invoices')
  getMyInvoices(@CurrentUser() user: any, @Query('estateId') estateId: string) {
    return this.service.getMyInvoices(user.id, estateId);
  }

  @Get('me/invoices/:id')
  getMyInvoiceById(@Param('id') id: string, @CurrentUser() user: any, @Query('estateId') estateId: string) {
    return this.service.getMyInvoiceById(id, user.id, estateId);
  }

  @Get('me/payments')
  getMyPayments(@CurrentUser() user: any, @Query('estateId') estateId: string) {
    return this.service.getMyPayments(user.id, estateId);
  }
}
