const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Fine for a book returned after its due date.
 * Every started day late counts as a full day. On time or early returns cost 0.
 * The result is rounded to cents.
 */
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number,
): number {
  if (Number.isNaN(dueDate.getTime()) || Number.isNaN(returnDate.getTime())) {
    throw new Error('dueDate and returnDate must be valid dates');
  }
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new Error('ratePerDay must be a non-negative number');
  }

  const lateMs = returnDate.getTime() - dueDate.getTime();
  if (lateMs <= 0) return 0;

  const daysLate = Math.ceil(lateMs / MS_PER_DAY);
  return Math.round(daysLate * ratePerDay * 100) / 100;
}