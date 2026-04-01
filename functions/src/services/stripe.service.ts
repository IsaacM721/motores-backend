import { getStripe } from "../config";

export async function createPaymentIntent(
  amountCents: number,
  metadata: Record<string, string>
) {
  const stripe = getStripe();
  return stripe.paymentIntents.create({
    amount: amountCents,
    currency: "usd",
    metadata,
    automatic_payment_methods: { enabled: true },
  });
}

export async function refundPaymentIntent(
  paymentIntentId: string,
  amountCents?: number
) {
  const stripe = getStripe();
  return stripe.refunds.create({
    payment_intent: paymentIntentId,
    ...(amountCents ? { amount: amountCents } : {}),
  });
}
