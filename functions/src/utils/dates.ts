import { Timestamp } from "firebase-admin/firestore";

/**
 * Calculate calendar days between two dates using half-open interval [start, end).
 */
export function daysBetween(start: Date, end: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const startDay = Math.floor(start.getTime() / msPerDay);
  const endDay = Math.floor(end.getTime() / msPerDay);
  return endDay - startDay;
}

/**
 * Check if two half-open intervals [a.start, a.end) and [b.start, b.end) overlap.
 */
export function intervalsOverlap(
  a: { start: Date; end: Date },
  b: { start: Date; end: Date }
): boolean {
  return a.start < b.end && b.start < a.end;
}

/**
 * Validate booking dates.
 */
export function validateBookingDates(startDate: Date, endDate: Date): string | null {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  if (startDate < now) {
    return "Start date cannot be in the past";
  }
  if (endDate <= startDate) {
    return "End date must be after start date";
  }
  const days = daysBetween(startDate, endDate);
  if (days < 1) {
    return "Minimum rental is 1 day";
  }
  if (days > 30) {
    return "Maximum rental is 30 days";
  }
  return null;
}

export function toTimestamp(date: Date): Timestamp {
  return Timestamp.fromDate(date);
}
