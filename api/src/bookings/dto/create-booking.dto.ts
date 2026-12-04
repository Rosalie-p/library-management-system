import { IsDateString, IsInt, Min } from 'class-validator';

export class CreateBookingDto {
  @IsInt()
  @Min(1)
  spaceId!: number;

  // ISO 8601, e.g. 2026-12-10T10:00:00.000Z
  @IsDateString()
  startTime!: string;

  @IsDateString()
  endTime!: string;
}