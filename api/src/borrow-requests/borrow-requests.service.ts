import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto.js';
import { calculateFine } from './fine-calculator.js';

const LOAN_DAYS = 14;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const ACTIVE_STATUSES: BorrowStatus[] = [
  BorrowStatus.PENDING,
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
];

// which status changes are allowed from each status
const TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  PENDING: [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
  APPROVED: [BorrowStatus.BORROWED, BorrowStatus.REJECTED],
  BORROWED: [BorrowStatus.RETURNED],
  REJECTED: [],
  RETURNED: [],
};

function finePerDay(): number {
  const rate = Number(process.env.FINE_RATE_PER_DAY);
  return Number.isFinite(rate) && rate >= 0 ? rate : 0.5;
}

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const books = await this.prisma.book.findMany({
      where: { id: { in: dto.bookIds } },
      select: { id: true },
    });
    if (books.length !== dto.bookIds.length) {
      const found = new Set(books.map((b) => b.id));
      const missing = dto.bookIds.filter((id) => !found.has(id));
      throw new NotFoundException(`Book(s) not found: ${missing.join(', ')}`);
    }

    // one active request per book per patron
    const existing = await this.prisma.borrowRequest.findMany({
      where: {
        userId,
        bookId: { in: dto.bookIds },
        status: { in: ACTIVE_STATUSES },
      },
      include: { book: { select: { title: true } } },
    });
    if (existing.length > 0) {
      const titles = existing.map((r) => r.book.title).join(', ');
      throw new ConflictException(`You already have an active request for: ${titles}`);
    }

    return this.prisma.$transaction(
      dto.bookIds.map((bookId) =>
        this.prisma.borrowRequest.create({
          data: { userId, bookId },
          include: { book: { select: { id: true, title: true, author: true } } },
        }),
      ),
    );
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
      include: { book: { select: { id: true, title: true, author: true } } },
    });
  }

  findAll(status?: string) {
    if (status && !Object.values(BorrowStatus).includes(status as BorrowStatus)) {
      throw new BadRequestException(
        `status must be one of: ${Object.values(BorrowStatus).join(', ')}`,
      );
    }
    return this.prisma.borrowRequest.findMany({
      where: status ? { status: status as BorrowStatus } : undefined,
      orderBy: { requestedAt: 'desc' },
      include: {
        book: { select: { id: true, title: true, author: true } },
        user: { select: { id: true, email: true, name: true } },
      },
    });
  }

  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    const request = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException(`Borrow request ${id} not found`);

    const next = dto.status;
    if (!TRANSITIONS[request.status].includes(next)) {
      throw new BadRequestException(
        `Cannot change a ${request.status} request to ${next}`,
      );
    }

    const now = new Date();
    const data: Prisma.BorrowRequestUpdateManyMutationInput = { status: next };

    if (next === BorrowStatus.BORROWED) {
      const book = await this.prisma.book.findUnique({
        where: { id: request.bookId },
        select: { totalCopies: true },
      });
      const out = await this.prisma.borrowRequest.count({
        where: { bookId: request.bookId, status: BorrowStatus.BORROWED },
      });
      if (!book || out >= book.totalCopies) {
        throw new ConflictException('No copies of this book are available right now');
      }
      data.dueDate = new Date(now.getTime() + LOAN_DAYS * MS_PER_DAY);
    }

    if (next === BorrowStatus.RETURNED) {
      data.returnedAt = now;
      // the fine is always worked out on the server from the stored due date
      data.fineAmount = request.dueDate
        ? calculateFine(request.dueDate, now, finePerDay())
        : 0;
    }

    // only update if nobody else changed the status in the meantime
    const result = await this.prisma.borrowRequest.updateMany({
      where: { id, status: request.status },
      data,
    });
    if (result.count === 0) {
      throw new ConflictException('This request was just changed by someone else. Reload and try again.');
    }

    return this.prisma.borrowRequest.findUnique({
      where: { id },
      include: {
        book: { select: { id: true, title: true, author: true } },
        user: { select: { id: true, email: true, name: true } },
      },
    });
  }
}
