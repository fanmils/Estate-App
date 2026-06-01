import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { OrderStatus } from '@prisma/client';
import { RegisterVendorDto } from './dto/register-vendor.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { PlaceOrderDto } from './dto/place-order.dto';

@Injectable()
export class MarketplaceService {
  constructor(private prisma: PrismaService) {}

  // ── Vendors ──────────────────────────────────────────────────────────────

  async registerVendor(userId: string, estateId: string, dto: RegisterVendorDto) {
    const existing = await this.prisma.vendor.findFirst({ where: { userId, estateId } });
    if (existing) throw new BadRequestException('You already have a vendor account for this estate');
    return this.prisma.vendor.create({
      data: { userId, estateId, businessName: dto.businessName, description: dto.description },
    });
  }

  async getVendors(estateId: string, activeOnly = true) {
    return this.prisma.vendor.findMany({
      where: { estateId, ...(activeOnly && { isActive: true }) },
      include: { _count: { select: { products: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async approveVendor(vendorId: string, estateId: string) {
    return this.updateVendorStatus(vendorId, estateId, true);
  }

  async suspendVendor(vendorId: string, estateId: string) {
    return this.updateVendorStatus(vendorId, estateId, false);
  }

  private async updateVendorStatus(vendorId: string, estateId: string, isActive: boolean) {
    const vendor = await this.prisma.vendor.findFirst({ where: { id: vendorId, estateId } });
    if (!vendor) throw new NotFoundException('Vendor not found');
    return this.prisma.vendor.update({ where: { id: vendorId }, data: { isActive } });
  }

  // ── Products ─────────────────────────────────────────────────────────────

  private async requireActiveVendor(userId: string, estateId: string) {
    const vendor = await this.prisma.vendor.findFirst({ where: { userId, estateId } });
    if (!vendor) throw new ForbiddenException('No vendor account found for this estate');
    if (!vendor.isActive) throw new ForbiddenException('Your vendor account is not yet approved');
    return vendor;
  }

  async createProduct(userId: string, estateId: string, dto: CreateProductDto) {
    const vendor = await this.requireActiveVendor(userId, estateId);
    return this.prisma.product.create({
      data: { vendorId: vendor.id, estateId, ...dto },
    });
  }

  async getMyProducts(userId: string, estateId: string) {
    const vendor = await this.prisma.vendor.findFirst({ where: { userId, estateId } });
    if (!vendor) return [];
    return this.prisma.product.findMany({
      where: { vendorId: vendor.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateProduct(userId: string, estateId: string, productId: string, dto: Partial<CreateProductDto>) {
    const vendor = await this.requireActiveVendor(userId, estateId);
    const product = await this.prisma.product.findFirst({ where: { id: productId, vendorId: vendor.id } });
    if (!product) throw new NotFoundException('Product not found');
    return this.prisma.product.update({ where: { id: productId }, data: dto });
  }

  async deleteProduct(userId: string, estateId: string, productId: string) {
    const vendor = await this.requireActiveVendor(userId, estateId);
    const product = await this.prisma.product.findFirst({ where: { id: productId, vendorId: vendor.id } });
    if (!product) throw new NotFoundException('Product not found');
    return this.prisma.product.update({ where: { id: productId }, data: { isActive: false } });
  }

  async browseProducts(estateId: string, category?: string, search?: string) {
    return this.prisma.product.findMany({
      where: {
        estateId,
        isActive: true,
        vendor: { isActive: true },
        ...(category && { category }),
        ...(search && { name: { contains: search, mode: 'insensitive' } }),
      },
      include: { vendor: { select: { businessName: true, logoUrl: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getProduct(productId: string, estateId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, estateId, isActive: true },
      include: { vendor: { select: { businessName: true, logoUrl: true } } },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  // ── Orders ────────────────────────────────────────────────────────────────

  async placeOrder(userId: string, estateId: string, dto: PlaceOrderDto) {
    const vendor = await this.prisma.vendor.findFirst({
      where: { id: dto.vendorId, estateId, isActive: true },
    });
    if (!vendor) throw new NotFoundException('Vendor not found or not active');

    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, vendorId: dto.vendorId, isActive: true },
    });

    if (products.length !== dto.items.length) {
      throw new BadRequestException('One or more products are unavailable');
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    let total = 0;
    const orderItems = dto.items.map((item) => {
      const product = productMap.get(item.productId)!;
      if (product.stock < item.quantity) {
        throw new BadRequestException(`Insufficient stock for ${product.name}`);
      }
      total += product.price * item.quantity;
      return { productId: item.productId, quantity: item.quantity, priceAtOrder: product.price };
    });

    const order = await this.prisma.$transaction(async (tx) => {
      for (const item of dto.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }
      return tx.order.create({
        data: {
          estateId,
          residentId: userId,
          vendorId: dto.vendorId,
          total,
          deliveryAddress: dto.deliveryAddress,
          items: { create: orderItems },
        },
        include: { items: { include: { product: true } }, vendor: true },
      });
    });

    return order;
  }

  async getMyOrders(userId: string, estateId: string) {
    return this.prisma.order.findMany({
      where: { residentId: userId, estateId },
      include: { items: { include: { product: true } }, vendor: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getVendorOrders(userId: string, estateId: string) {
    const vendor = await this.prisma.vendor.findFirst({ where: { userId, estateId } });
    if (!vendor) return [];
    return this.prisma.order.findMany({
      where: { vendorId: vendor.id, estateId },
      include: { items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateOrderStatus(userId: string, estateId: string, orderId: string, status: OrderStatus) {
    const vendor = await this.prisma.vendor.findFirst({ where: { userId, estateId } });
    if (!vendor) throw new ForbiddenException('No vendor account');
    const order = await this.prisma.order.findFirst({ where: { id: orderId, vendorId: vendor.id, estateId } });
    if (!order) throw new NotFoundException('Order not found');
    return this.prisma.order.update({ where: { id: orderId }, data: { status } });
  }
}
