import { PricingBreakdown } from "../types";
import { daysBetween } from "../utils/dates";

const PRICE_LEVEL_DAILY_RATES: Record<string, number> = {
  "$":     3000,  // $30/day in cents
  "$$":    5000,  // $50/day
  "$$$":   7000,  // $70/day
  "$$$$":  8500,  // $85/day
  "$$$$$": 10000, // $100/day
};

const SERVICE_FEE_RATE = 0.10;

export function getDailyRate(priceLevel: string): number {
  return PRICE_LEVEL_DAILY_RATES[priceLevel] ?? 5000;
}

export function calculatePricing(
  priceLevel: string,
  startDate: Date,
  endDate: Date
): PricingBreakdown {
  const totalDays = daysBetween(startDate, endDate);
  const dailyRate = getDailyRate(priceLevel);
  const subtotal = dailyRate * totalDays;
  const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE);
  const total = subtotal + serviceFee;

  return { dailyRate, totalDays, subtotal, serviceFee, total };
}
