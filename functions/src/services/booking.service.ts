import { db } from "../config";
import { Booking, BookingStatus } from "../types";
import { Errors } from "../utils/errors";
import { intervalsOverlap, validateBookingDates, toTimestamp } from "../utils/dates";
import { calculatePricing } from "./pricing.service";
import { createPaymentIntent, refundPaymentIntent } from "./stripe.service";
import { FieldValue, Timestamp } from "firebase-admin/firestore";

const bookingsRef = db.collection("bookings");
const carsRef = db.collection("cars");

const ACTIVE_STATUSES: BookingStatus[] = ["pending", "confirmed", "active"];

const VALID_TRANSITIONS: Record<string, BookingStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["active", "cancelled"],
  active: ["completed"],
};

export async function createBooking(
  userId: string,
  vehicleId: string,
  startDateStr: string,
  endDateStr: string
) {
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  const dateError = validateBookingDates(startDate, endDate);
  if (dateError) throw Errors.validation(dateError);

  return db.runTransaction(async (tx) => {
    // 1. Fetch and validate car
    const carDoc = await tx.get(carsRef.doc(vehicleId));
    if (!carDoc.exists) throw Errors.notFound("Car");

    const car = carDoc.data()!;
    if (!car.isActive) throw Errors.validation("This vehicle is no longer listed");
    if (!car.isAvailable) throw Errors.validation("This vehicle is not currently available");

    // 2. Check for overlapping bookings
    const existingSnapshot = await tx.get(
      bookingsRef
        .where("vehicleId", "==", vehicleId)
        .where("status", "in", ACTIVE_STATUSES)
    );

    const newInterval = { start: startDate, end: endDate };
    for (const doc of existingSnapshot.docs) {
      const booking = doc.data();
      const existingInterval = {
        start: (booking.startDate as Timestamp).toDate(),
        end: (booking.endDate as Timestamp).toDate(),
      };
      if (intervalsOverlap(newInterval, existingInterval)) {
        throw Errors.conflict(
          "This vehicle is already booked for the selected dates"
        );
      }
    }

    // 3. Calculate pricing server-side
    const pricing = calculatePricing(car.priceLevel, startDate, endDate);

    // 4. Create a placeholder booking doc to get the ID
    const bookingRef = bookingsRef.doc();

    // 5. Create Stripe PaymentIntent (outside transaction is fine - idempotent)
    const paymentIntent = await createPaymentIntent(pricing.total, {
      bookingId: bookingRef.id,
      userId,
      vehicleId,
    });

    // 6. Write the booking
    const booking: Booking = {
      userId,
      vehicleId,
      vehicleName: car.name,
      startDate: toTimestamp(startDate),
      endDate: toTimestamp(endDate),
      status: "pending",
      stripePaymentIntentId: paymentIntent.id,
      dailyRate: pricing.dailyRate,
      totalDays: pricing.totalDays,
      subtotal: pricing.subtotal,
      serviceFee: pricing.serviceFee,
      total: pricing.total,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };

    tx.set(bookingRef, booking);

    return {
      bookingId: bookingRef.id,
      clientSecret: paymentIntent.client_secret,
      pricing,
    };
  });
}

export async function getUserBookings(userId: string): Promise<Booking[]> {
  const snapshot = await bookingsRef
    .where("userId", "==", userId)
    .orderBy("createdAt", "desc")
    .get();

  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Booking));
}

export async function getBookingById(
  bookingId: string,
  userId: string
): Promise<Booking> {
  const doc = await bookingsRef.doc(bookingId).get();
  if (!doc.exists) throw Errors.notFound("Booking");

  const booking = { id: doc.id, ...doc.data() } as Booking;
  if (booking.userId !== userId) throw Errors.notFound("Booking");
  return booking;
}

export async function cancelBooking(
  bookingId: string,
  userId: string,
  reason?: string
): Promise<void> {
  const doc = await bookingsRef.doc(bookingId).get();
  if (!doc.exists) throw Errors.notFound("Booking");

  const booking = doc.data() as Booking;
  if (booking.userId !== userId) throw Errors.notFound("Booking");

  if (!["pending", "confirmed"].includes(booking.status)) {
    throw Errors.validation(`Cannot cancel a booking with status "${booking.status}"`);
  }

  // Refund if payment was captured
  if (booking.status === "confirmed" && booking.stripePaymentIntentId) {
    await refundPaymentIntent(booking.stripePaymentIntentId);
  }

  await bookingsRef.doc(bookingId).update({
    status: "cancelled",
    cancelledAt: FieldValue.serverTimestamp(),
    cancellationReason: reason ?? "Cancelled by user",
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function updateBookingStatus(
  bookingId: string,
  newStatus: BookingStatus
): Promise<void> {
  const doc = await bookingsRef.doc(bookingId).get();
  if (!doc.exists) throw Errors.notFound("Booking");

  const booking = doc.data() as Booking;
  const allowedNext = VALID_TRANSITIONS[booking.status];
  if (!allowedNext?.includes(newStatus)) {
    throw Errors.validation(
      `Cannot transition from "${booking.status}" to "${newStatus}"`
    );
  }

  await bookingsRef.doc(bookingId).update({
    status: newStatus,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function confirmBookingByPaymentIntent(
  paymentIntentId: string
): Promise<void> {
  const snapshot = await bookingsRef
    .where("stripePaymentIntentId", "==", paymentIntentId)
    .limit(1)
    .get();

  if (snapshot.empty) return;

  const doc = snapshot.docs[0];
  const booking = doc.data() as Booking;

  if (booking.status !== "pending") return;

  await doc.ref.update({
    status: "confirmed",
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function failBookingByPaymentIntent(
  paymentIntentId: string
): Promise<void> {
  const snapshot = await bookingsRef
    .where("stripePaymentIntentId", "==", paymentIntentId)
    .limit(1)
    .get();

  if (snapshot.empty) return;

  const doc = snapshot.docs[0];
  const booking = doc.data() as Booking;

  if (booking.status !== "pending") return;

  await doc.ref.update({
    status: "cancelled",
    cancellationReason: "Payment failed",
    cancelledAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
}
