import { describe, expect, it } from 'vitest';
import { calculateFine } from './fine-calculator.js';

const due = new Date('2026-12-10T12:00:00.000Z');
const RATE = 0.5;

describe('calculateFine', () => {
  it('is 0 for an on-time return', () => {
    const returned = new Date('2026-12-09T09:00:00.000Z');
    expect(calculateFine(due, returned, RATE)).toBe(0);
  });

  it('is 0 when returned exactly at the due date', () => {
    expect(calculateFine(due, new Date(due), RATE)).toBe(0);
  });

  it('charges per full day for a late return', () => {
    const returned = new Date('2026-12-13T12:00:00.000Z'); // 3 days late
    expect(calculateFine(due, returned, RATE)).toBe(1.5);
  });

  it('counts a partly elapsed day as a full day', () => {
    const returned = new Date('2026-12-10T13:00:00.000Z'); // 1 hour late
    expect(calculateFine(due, returned, RATE)).toBe(0.5);
  });

  it('rounds to cents', () => {
    const returned = new Date('2026-12-13T12:00:00.000Z'); // 3 days late
    expect(calculateFine(due, returned, 0.333)).toBe(1);
  });

  it('rejects a negative rate', () => {
    expect(() => calculateFine(due, new Date(due), -1)).toThrow();
  });

  it('rejects an invalid date', () => {
    expect(() => calculateFine(due, new Date('nope'), RATE)).toThrow();
  });
});
