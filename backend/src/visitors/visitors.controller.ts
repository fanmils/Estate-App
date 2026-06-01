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
} from '@nestjs/common';
import { VisitorsService } from './visitors.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateVisitorDto } from './dto/create-visitor.dto';

@Controller('visitors')
@UseGuards(JwtAuthGuard)
export class VisitorsController {
  constructor(private service: VisitorsService) {}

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
  create(
    @CurrentUser() user: any,
    @Query('estateId') estateId: string,
    @Body() dto: CreateVisitorDto,
  ) {
    return this.service.create(user.id, estateId, dto);
  }

  @Put(':id/arrive')
  logArrival(
    @Param('id') id: string,
    @Query('estateId') estateId: string,
    @CurrentUser() user: any,
  ) {
    return this.service.logArrival(id, estateId, user.id);
  }

  @Put(':id/depart')
  logDeparture(@Param('id') id: string, @Query('estateId') estateId: string) {
    return this.service.logDeparture(id, estateId);
  }
}
