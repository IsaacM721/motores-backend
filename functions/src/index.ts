import { onRequest } from "firebase-functions/v2/https";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import express from "express";
import cors from "cors";
import { stripeWebhookSecret } from "./config";
import { AppError } from "./utils/errors";

import carRoutes from "./routes/car.routes";
import bookingRoutes from "./routes/booking.routes";
import userRoutes from "./routes/user.routes";
import stripeRoutes from "./routes/stripe.routes";
import { handleUserCreated } from "./triggers/auth.triggers";

// ─── Main API ────────────────────────────────────────────────────────
const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

app.use("/cars", carRoutes);
app.use("/bookings", bookingRoutes);
app.use("/users", userRoutes);

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Error handler
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: { code: err.code, message: err.message },
      });
      return;
    }
    console.error("Unhandled error:", err);
    res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
  }
);

export const api = onRequest(
  { region: "us-east1", memory: "512MiB" },
  app
);

// ─── Stripe Webhook (separate function, raw body) ───────────────────
const webhookApp = express();
webhookApp.use(cors({ origin: true }));
webhookApp.use(express.raw({ type: "application/json" }));
webhookApp.use("/", stripeRoutes);

export const stripeWebhook = onRequest(
  {
    region: "us-east1",
    secrets: [stripeWebhookSecret],
  },
  webhookApp
);

// ─── Firestore Triggers ─────────────────────────────────────────────
export const onUserProfileCreated = onDocumentCreated(
  "users/{uid}",
  (event) => {
    const snapshot = event.data;
    if (!snapshot) return;
    return handleUserCreated(snapshot);
  }
);
