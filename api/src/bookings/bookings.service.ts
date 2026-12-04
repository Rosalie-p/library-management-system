import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

const MAX_HOURS = 4;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  findSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }

  async create(userId: number, dto: CreateBookingDto) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    if (end <= start) {
      throw new BadRequestException('endTime must be after startTime');
    }
    if (start < new Date()) {
      throw new BadRequestException('startTime must be in the future');
    }
    if (end.getTime() - start.getTime() > MAX_HOURS * 60 * 60 * 1000) {
      throw new BadRequestException(`A booking can be at most ${MAX_HOURS} hours`);
    }

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) throw new NotFoundException(`Space ${dto.spaceId} not found`);

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          // any confirmed booking on this space that overlaps the requested slot
          const clash = await tx.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              status: BookingStatus.CONFIRMED,
              startTime: { lt: end },
              endTime: { gt: start },
            },
          });
          if (clash) {
            throw new ConflictException(
              `${space.name} is already booked from ${clash.startTime.toISOString()} to ${clash.endTime.toISOString()}`,
            );
          }
          return tx.booking.create({
            data: { spaceId: dto.spaceId, userId, startTime: start, endTime: end },
            include: { space: true },
          });
        },
             {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          maxWait: 10000,
          timeout: 15000,
        }, 
      );
    } catch (e) {
      // two requests raced for the same slot and the database rejected one
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2034') {
        throw new ConflictException('That slot was just taken. Please try again.');
      }
      throw e;
    }
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { startTime: 'asc' },
      include: { space: true },
    });
  }

  findAll() {
    return this.prisma.booking.findMany({
      orderBy: { startTime: 'asc' },
      include: {
        space: true,
        user: { select: { id: true, email: true, name: true } },
      },
    });
  }
}