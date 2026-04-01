import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import Stripe from "stripe";
import { defineString, defineSecret } from "firebase-functions/params";

const stripeSecretKey = defineSecret("STRIPE_SECRET_KEY");
export const stripeWebhookSecret = defineSecret("STRIPE_WEBHOOK_SECRET");
export const adminUids = defineString("ADMIN_UIDS", { default: "" });

initializeApp();

export const db = getFirestore();
export const auth = getAuth();

export function getStripe(): Stripe {
  return new Stripe(stripeSecretKey.value());
}
