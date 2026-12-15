import Stripe from "stripe";
import { getConnections } from "./settings";

// Online payment is off until a Stripe key is saved on /admin/connections.
export async function stripeClient(): Promise<Stripe | null> {
  const { stripeSecretKey } = await getConnections();
  return stripeSecretKey ? new Stripe(stripeSecretKey) : null;
}

// Stripe's shortest checkout is 30 minutes. The hold outlives it a little, so a last-second payment still lands on a held seat.
const HOLD_MINUTES = 36;
const GRACE_MINUTES = 5;
export const holdUntil = () => new Date(Date.now() + HOLD_MINUTES * 60_000);
// Worked out from the saved hold, so a double submit sends Stripe the same request twice.
export const checkoutExpiry = (hold: Date | null) => Math.floor((hold ?? holdUntil()).getTime() / 1000) - GRACE_MINUTES * 60;

export const intentId = (s: Stripe.Checkout.Session) => (typeof s.payment_intent === "string" ? s.payment_intent : (s.payment_intent?.id ?? ""));

// Full refund. The key makes a webhook retry or a double click harmless. Returns the amount, or null when Stripe refused.
export async function refundAll(paymentIntent: string): Promise<number | null> {
  const stripe = await stripeClient();
  if (!stripe || !paymentIntent) return null;
  try {
    return (await stripe.refunds.create({ payment_intent: paymentIntent }, { idempotencyKey: `refund:${paymentIntent}:full` })).amount;
  } catch (err) {
    console.error(`[refund] ${paymentIntent}`, err);
    return null;
  }
}

// Closes an unpaid checkout page so it can no longer be paid. Already paid or closed is fine.
export async function closeCheckout(sessionId: string): Promise<void> {
  if (!sessionId) return;
  try {
    await (await stripeClient())?.checkout.sessions.expire(sessionId);
  } catch {
    /* already finished */
  }
}
