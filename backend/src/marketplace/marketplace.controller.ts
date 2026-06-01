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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { OrderStatus, Role } from '@prisma/client';
import { MarketplaceService } from './marketplace.service';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RegisterVendorDto } from './dto/register-vendor.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { PlaceOrderDto } from './dto/place-order.dto';

@Controller('marketplace')
@UseGuards(JwtAuthGuard)
export class MarketplaceController {
  constructor(
    private service: MarketplaceService,
    private cloudinary: CloudinaryService,
  ) {}

  // ── Vendors ──────────────────────────────────────────────────────────────

  @Post('vendors/register')
  registerVendor(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Body() dto: RegisterVendorDto,
  ) {
    return this.service.registerVendor(user.id, estateId, dto);
  }

  @Get('vendors')
  getVendors(@Query('estateId') estateId: string) {
    return this.service.getVendors(estateId);
  }

  // ── Products ─────────────────────────────────────────────────────────────

  @Post('products')
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage() }))
  async createProduct(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Body() dto: CreateProductDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (file?.buffer) {
      const result = await this.cloudinary.uploadBuffer(file.buffer, `products/${estateId}`);
      dto.imageUrl = result.url;
    }
    return this.service.createProduct(user.id, estateId, dto);
  }

  @Get('products/mine')
  getMyProducts(@CurrentUser() user: any, @Query('estateId') estateId: string) {
    return this.service.getMyProducts(user.id, estateId);
  }

  @Get('products')
  browseProducts(
    @Query('estateId') estateId: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.service.browseProducts(estateId, category, search);
  }

  @Get('products/:id')
  getProduct(@Param('id') id: string, @Query('estateId') estateId: string) {
    return this.service.getProduct(id, estateId);
  }

  @Put('products/:id')
  @UseInterceptors(FileInterceptor('image', { storage: memoryStorage() }))
  async updateProduct(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Param('id') id: string,
    @Body() dto: Partial<CreateProductDto>,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (file?.buffer) {
      const result = await this.cloudinary.uploadBuffer(file.buffer, `products/${estateId}`);
      dto.imageUrl = result.url;
    }
    return this.service.updateProduct(user.id, estateId, id, dto);
  }

  @Delete('products/:id')
  deleteProduct(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Param('id') id: string,
  ) {
    return this.service.deleteProduct(user.id, estateId, id);
  }

  // ── Orders ────────────────────────────────────────────────────────────────

  @Post('orders')
  placeOrder(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Body() dto: PlaceOrderDto,
  ) {
    return this.service.placeOrder(user.id, estateId, dto);
  }

  @Get('orders/mine')
  getMyOrders(@CurrentUser() user: any, @Query('estateId') estateId: string) {
    return this.service.getMyOrders(user.id, estateId);
  }

  @Get('orders/vendor')
  getVendorOrders(@CurrentUser() user: any, @Query('estateId') estateId: string) {
    return this.service.getVendorOrders(user.id, estateId);
  }

  @Put('orders/:id/status')
  updateOrderStatus(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Param('id') id: string,
    @Body('status') status: OrderStatus,
  ) {
    return this.service.updateOrderStatus(user.id, estateId, id, status);
  }
}
