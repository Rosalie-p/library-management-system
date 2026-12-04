import { Module } from '@nestjs/common';
import { BookingsController, SpacesController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';

@Module({
  controllers: [BookingsController, SpacesController],
  providers: [BookingsService],
})
export class BookingsModule {}