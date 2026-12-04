import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BorrowRequestsService } from './borrow-requests.service.js';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('borrow-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BorrowRequestsController {
  constructor(private readonly service: BorrowRequestsService) {}

  // any logged-in user: request the books on their reading list
  @Post()
  create(
    @Req() req: { user: { id: number } },
    @Body() dto: CreateBorrowRequestDto,
  ) {
    return this.service.create(req.user.id, dto);
  }

  // any logged-in user: their own requests
  @Get('mine')
  findMine(@Req() req: { user: { id: number } }) {
    return this.service.findMine(req.user.id);
  }

  // librarian only: every request, optionally filtered by ?status=
  @Get()
  @Roles('LIBRARIAN')
  findAll(@Query('status') status?: string) {
    return this.service.findAll(status);
  }

  // librarian only: change status (fines are calculated on return)
  @Patch(':id')
  @Roles('LIBRARIAN')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBorrowRequestDto,
  ) {
    return this.service.updateStatus(id, dto);
  }
}