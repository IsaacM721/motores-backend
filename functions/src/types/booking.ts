import { Timestamp } from "firebase-admin/firestore";

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "active"
  | "completed"
  | "cancelled";

export interface Booking {
  id?: string;
  userId: string;
  vehicleId: string;
  vehicleName: string;
  startDate: Timestamp;
  endDate: Timestamp;
  status: BookingStatus;
  stripePaymentIntentId: string;
  dailyRate: number;
  totalDays: number;
  subtotal: number;
  serviceFee: number;
  total: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  cancelledAt?: Timestamp;
  cancellationReason?: string;
}

export interface PricingBreakdown {
  dailyRate: number;
  totalDays: number;
  subtotal: number;
  serviceFee: number;
  total: number;
}
