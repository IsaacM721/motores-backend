import { Router } from "express";
import { getStripe, stripeWebhookSecret } from "../config";
import {
  confirmBookingByPaymentIntent,
  failBookingByPaymentIntent,
} from "../services/booking.service";

const router = Router();

// Stripe webhook — expects raw body (configured in index.ts)
router.post("/", async (req, res) => {
  const stripe = getStripe();
  const sig = req.headers["stripe-signature"] as string;

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      stripeWebhookSecret.value()
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Webhook signature verification failed:", message);
    res.status(400).json({ error: `Webhook Error: ${message}` });
    return;
  }

  switch (event.type) {
    case "payment_intent.succeeded": {
      const pi = event.data.object;
      console.log(`Payment succeeded: ${pi.id}`);
      await confirmBookingByPaymentIntent(pi.id);
      break;
    }
    case "payment_intent.payment_failed": {
      const pi = event.data.object;
      console.log(`Payment failed: ${pi.id}`);
      await failBookingByPaymentIntent(pi.id);
      break;
    }
    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  res.json({ received: true });
});

export default router;
