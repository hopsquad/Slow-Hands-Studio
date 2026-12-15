import type Stripe from "stripe";
import { recordBookingPaid } from "@/lib/server/bookings";
import { recordOrderPaid } from "@/lib/server/orders";
import { getConnections } from "@/lib/server/settings";
import { stripeClient } from "@/lib/server/stripe";

export const runtime = "nodejs";

// Payment is also confirmed when the guest lands back on their page; this covers a closed tab. Both are safe to repeat.
export async function POST(req: Request) {
  const { stripeWebhookSecret } = await getConnections();
  const stripe = await stripeClient();
  if (!stripe || !stripeWebhookSecret) return new Response("Not configured", { status: 503 });

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(raw, req.headers.get("stripe-signature") ?? "", stripeWebhookSecret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    try {
      if (session.metadata?.kind === "booking") await recordBookingPaid(session);
      if (session.metadata?.kind === "order") await recordOrderPaid(session);
    } catch (err) {
      console.error("[stripe] record failed", err);
      return new Response("Retry", { status: 500 });
    }
  }
  return new Response("ok");
}
