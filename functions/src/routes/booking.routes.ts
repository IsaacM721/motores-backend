import { Router } from "express";
import { z } from "zod";
import { AuthRequest, verifyAuth, verifyAdminRole } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import * as bookingService from "../services/booking.service";

const router = Router();

const createBookingSchema = z.object({
  vehicleId: z.string().min(1),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
});

const cancelBookingSchema = z.object({
  reason: z.string().optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(["confirmed", "active", "completed", "cancelled"]),
});

// Create booking
router.post(
  "/",
  verifyAuth,
  validateBody(createBookingSchema),
  async (req, res, next) => {
    try {
      const uid = (req as AuthRequest).uid;
      const { vehicleId, startDate, endDate } = req.body;
      const result = await bookingService.createBooking(
        uid,
        vehicleId,
        startDate,
        endDate
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }
);

// List user's bookings
router.get("/", verifyAuth, async (req, res, next) => {
  try {
    const uid = (req as AuthRequest).uid;
    const bookings = await bookingService.getUserBookings(uid);
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

// Get single booking
router.get("/:id", verifyAuth, async (req, res, next) => {
  try {
    const uid = (req as AuthRequest).uid;
    const booking = await bookingService.getBookingById(req.params.id as string, uid);
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

// Cancel booking
router.post(
  "/:id/cancel",
  verifyAuth,
  validateBody(cancelBookingSchema),
  async (req, res, next) => {
    try {
      const uid = (req as AuthRequest).uid;
      await bookingService.cancelBooking(req.params.id as string, uid, req.body.reason);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

// Admin: update booking status
router.patch(
  "/:id/status",
  verifyAuth,
  verifyAdminRole,
  validateBody(updateStatusSchema),
  async (req, res, next) => {
    try {
      await bookingService.updateBookingStatus(req.params.id as string, req.body.status);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
