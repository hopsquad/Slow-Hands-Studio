import type { Prisma, Workshop } from "@prisma/client";
import type Stripe from "stripe";
import { db } from "./db";
import { customerFor, newRef, newToken } from "./customers";
import { bookingLink, bookingPath, notifyBooking } from "./messaging";
import { checkoutExpiry, closeCheckout, holdUntil, intentId, refundAll, stripeClient } from "./stripe";
import { MAX_SEATS, remaining, workshopState, type Claim } from "../inventory";
import { fullDate } from "../dates";
import { money } from "../format";

export class SiteError extends Error {}

type SeatRow = { seats: number; status: string; holdExpiresAt: Date | null };
const toClaim = (b: SeatRow): Claim => ({ qty: b.seats, firm: b.status === "confirmed", holdExpiresAt: b.status === "pending" ? b.holdExpiresAt : null });

const LIVE: Prisma.BookingWhereInput = { status: { in: ["confirmed", "pending"] } };

export async function seatsLeft(workshops: Pick<Workshop, "id" | "capacity">[]): Promise<Map<string, number>> {
  const rows = await db.booking.findMany({ where: { workshopId: { in: workshops.map((w) => w.id) }, ...LIVE }, select: { workshopId: true, seats: true, status: true, holdExpiresAt: true } });
  const now = new Date();
  return new Map(workshops.map((w) => [w.id, remaining(w.capacity, rows.filter((r) => r.workshopId === w.id).map(toClaim), now)]));
}

// Locks the workshop row first, so two people booking the last seat are handled one after the other.
async function lockedSeatsLeft(tx: Prisma.TransactionClient, workshopId: string, except?: string): Promise<{ workshop: Workshop; left: number }> {
  await tx.$queryRaw`SELECT id FROM "Workshop" WHERE id = ${workshopId} FOR UPDATE`;
  const workshop = await tx.workshop.findUniqueOrThrow({ where: { id: workshopId } });
  const rows = await tx.booking.findMany({ where: { workshopId, ...LIVE, ...(except ? { id: { not: except } } : {}) }, select: { seats: true, status: true, holdExpiresAt: true } });
  return { workshop, left: remaining(workshop.capacity, rows.map(toClaim), new Date()) };
}

export type BookingInput = { slug: string; requestKey: string; name: string; email: string; phone: string; seats: number; notes: string };

// Returns where to send the guest next: Stripe when there is something to pay online, otherwise their booking page.
export async function startBooking(input: BookingInput): Promise<string> {
  const found = await db.workshop.findFirst({ where: { slug: input.slug, status: "published" }, select: { id: true } });
  if (!found) throw new SiteError("That workshop isn't open for booking any more.");
  const stripe = await stripeClient();

  const { booking, workshop, replaced, fresh } = await db.$transaction(async (tx) => {
    const { workshop, left } = await lockedSeatsLeft(tx, found.id);
    const same = await tx.booking.findUnique({ where: { requestKey: input.requestKey } });
    if (same) return { booking: same, workshop, replaced: [] as string[], fresh: false };

    // Someone who went back and started again gets their own held seats back first.
    const own = await tx.booking.findMany({ where: { workshopId: workshop.id, status: "pending", holdExpiresAt: { gt: new Date() }, customer: { email: input.email.toLowerCase() } } });
    const free = left + own.reduce((n, b) => n + b.seats, 0);
    const state = workshopState(workshop, free, new Date());
    if (state === "past" || state === "closed") throw new SiteError("Booking has closed for this one.");
    if (state === "full") throw new SiteError("This one just filled up.");
    if (input.seats < 1 || input.seats > MAX_SEATS) throw new SiteError(`You can book up to ${MAX_SEATS} seats at a time.`);
    if (input.seats > free) throw new SiteError(free === 1 ? "There's only 1 seat left." : `There are only ${free} seats left.`);
    if (own.length) await tx.booking.updateMany({ where: { id: { in: own.map((b) => b.id) } }, data: { status: "expired", holdExpiresAt: null } });

    const customer = await customerFor(tx, input);
    const amountCents = workshop.priceCents * input.seats;
    const online = Boolean(stripe) && amountCents >= 50 && !workshop.sample;
    const booking = await tx.booking.create({
      data: {
        ref: newRef(),
        token: newToken(),
        requestKey: input.requestKey,
        workshopId: workshop.id,
        customerId: customer.id,
        seats: input.seats,
        notes: input.notes,
        amountCents,
        currency: workshop.currency,
        status: online ? "pending" : "confirmed",
        holdExpiresAt: online ? holdUntil() : null,
      },
    });
    return { booking, workshop, replaced: own.map((b) => b.stripeSessionId), fresh: true };
  });

  for (const id of replaced) await closeCheckout(id);
  if (booking.status !== "pending") {
    if (fresh) await notifyBooking(booking.id, ["booking_confirmed", "owner_booking"]);
    return bookingPath(booking);
  }
  if (!stripe) throw new SiteError("Online payment isn't available right now. Write to us and we'll save your seat.");
  if (booking.stripeSessionId) return bookingPath(booking);

  const back = bookingLink(booking);
  try {
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        payment_method_types: ["card"],
        line_items: [{ quantity: booking.seats, price_data: { currency: booking.currency.toLowerCase(), unit_amount: workshop.priceCents, product_data: { name: workshop.title, description: fullDate(workshop.startsAt, workshop.timezone) } } }],
        client_reference_id: booking.ref,
        metadata: { kind: "booking", id: booking.id },
        customer_email: input.email,
        expires_at: checkoutExpiry(booking.holdExpiresAt),
        success_url: back,
        cancel_url: back,
      },
      { idempotencyKey: `booking:${booking.id}` },
    );
    if (!session.url) throw new Error("no checkout url");
    await db.booking.update({ where: { id: booking.id }, data: { stripeSessionId: session.id } });
    return session.url;
  } catch (err) {
    console.error("[booking] checkout failed", err);
    await db.booking.updateMany({ where: { id: booking.id, status: "pending" }, data: { status: "expired", holdExpiresAt: null } });
    throw new SiteError("We couldn't open the payment page. Nothing was charged. Please try again.");
  }
}

// Safe to call any number of times: from the webhook, and when the guest lands back on their page.
export async function recordBookingPaid(session: Stripe.Checkout.Session): Promise<void> {
  const id = session.metadata?.id;
  if (session.payment_status !== "paid" || !id) return;
  const found = await db.booking.findUnique({ where: { id }, select: { workshopId: true } });
  if (!found) return;
  const pi = intentId(session);
  const outcome = await db.$transaction(async (tx) => {
    const { left } = await lockedSeatsLeft(tx, found.workshopId, id);
    const b = await tx.booking.findUniqueOrThrow({ where: { id } });
    if (b.paidAt) return "already";
    const paid = { paidAt: new Date(), paidCents: session.amount_total ?? b.amountCents, paidMethod: "online", stripePaymentIntentId: pi, stripeSessionId: session.id, holdExpiresAt: null };
    const keep = b.status !== "cancelled" && left >= b.seats;
    await tx.booking.update({ where: { id }, data: { ...paid, status: keep ? "confirmed" : "cancelled" } });
    return keep ? "confirmed" : "return";
  });
  if (outcome === "confirmed") await notifyBooking(id, ["booking_confirmed", "owner_booking"]);
  if (outcome === "return") {
    const cents = await refundAll(pi);
    if (cents != null) await db.booking.update({ where: { id }, data: { refundedAt: new Date(), refundedCents: cents } });
    const currency = session.currency === "mxn" ? "MXN" : "USD";
    await notifyBooking(id, ["payment_returned"], cents != null ? `Your full payment of ${money(cents, currency)} is on its way back to your card.` : "We'll return your payment and write to you when it's done.");
    await notifyBooking(id, ["owner_payment_issue"], cents != null ? "It was refunded in full automatically." : "The automatic refund FAILED. Please refund it in Stripe.");
  }
}

// Asks Stripe about an unfinished booking, so payment shows up even if the webhook is late or not set up.
export async function syncBooking(b: { id: string; status: string; paidAt: Date | null; stripeSessionId: string; holdExpiresAt: Date | null }): Promise<string | null> {
  if (b.paidAt || b.status !== "pending") return null;
  try {
    const stripe = b.stripeSessionId ? await stripeClient() : null;
    const session = stripe ? await stripe.checkout.sessions.retrieve(b.stripeSessionId) : null;
    if (session?.payment_status === "paid") {
      await recordBookingPaid(session);
      return null;
    }
    if (session?.status === "open") return session.url;
  } catch (err) {
    console.error("[booking] sync failed", err);
    return null;
  }
  if (!b.holdExpiresAt || b.holdExpiresAt <= new Date()) await db.booking.updateMany({ where: { id: b.id, status: "pending" }, data: { status: "expired", holdExpiresAt: null } });
  return null;
}
