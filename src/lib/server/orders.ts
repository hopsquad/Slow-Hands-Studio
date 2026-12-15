import type { Prisma, Product, ProductVariant } from "@prisma/client";
import type Stripe from "stripe";
import { db } from "./db";
import { SiteError } from "./bookings";
import { customerFor, newRef, newToken } from "./customers";
import { notifyOrder, orderLink, orderPath } from "./messaging";
import { checkoutExpiry, closeCheckout, holdUntil, intentId, refundAll, stripeClient } from "./stripe";
import { MAX_QTY, remaining, tracksStock } from "../inventory";
import { money } from "../format";

export type ProductWithVariants = Product & { variants: ProductVariant[] };

// Stock on the shelf minus pieces someone is paying for right now. Null means there is no limit.
async function availability(tx: Prisma.TransactionClient, product: ProductWithVariants, exceptOrder?: string): Promise<{ whole: number | null; byVariant: Map<string, number> }> {
  if (!tracksStock(product.kind)) return { whole: null, byVariant: new Map() };
  const held = await tx.orderItem.findMany({
    where: { productId: product.id, order: { status: "pending", holdExpiresAt: { gt: new Date() }, ...(exceptOrder ? { id: { not: exceptOrder } } : {}) } },
    select: { qty: true, variantId: true },
  });
  const left = (stock: number, variantId: string | null) =>
    remaining(stock, held.filter((h) => h.variantId === variantId).map((h) => ({ qty: h.qty, firm: true, holdExpiresAt: null })), new Date());
  const byVariant = new Map(product.variants.map((v) => [v.id, left(v.stock, v.id)]));
  return { whole: product.variants.length ? [...byVariant.values()].reduce((a, b) => a + b, 0) : left(product.stock, null), byVariant };
}

export const productAvailability = (p: ProductWithVariants) => availability(db, p);

async function lockProduct(tx: Prisma.TransactionClient, id: string): Promise<ProductWithVariants> {
  await tx.$queryRaw`SELECT id FROM "Product" WHERE id = ${id} FOR UPDATE`;
  return tx.product.findUniqueOrThrow({ where: { id }, include: { variants: { orderBy: { sort: "asc" } } } });
}

export type OrderInput = { slug: string; requestKey: string; variantId: string; qty: number; fulfilment: string; address: string; name: string; email: string; phone: string; notes: string };

export async function startOrder(input: OrderInput): Promise<string> {
  const found = await db.product.findFirst({ where: { slug: input.slug, status: "published" }, select: { id: true } });
  if (!found) throw new SiteError("That piece isn't on the site any more.");
  const stripe = await stripeClient();

  const { order, name, unitCents, shippingCents, qty, replaced, fresh } = await db.$transaction(async (tx) => {
    const product = await lockProduct(tx, found.id);
    const same = await tx.order.findUnique({ where: { requestKey: input.requestKey }, include: { items: true } });
    if (same) return { order: same, name: same.items[0]?.name ?? product.title, unitCents: same.items[0]?.unitCents ?? 0, shippingCents: same.shippingCents, qty: same.items[0]?.qty ?? 1, replaced: [] as string[], fresh: false };

    const own = await tx.order.findMany({ where: { status: "pending", holdExpiresAt: { gt: new Date() }, customer: { email: input.email.toLowerCase() }, items: { some: { productId: product.id } } } });
    if (own.length) await tx.order.updateMany({ where: { id: { in: own.map((o) => o.id) } }, data: { status: "expired", holdExpiresAt: null } });

    const variant = product.variants.length ? product.variants.find((v) => v.id === input.variantId) : null;
    if (product.variants.length && !variant) throw new SiteError("Pick an option first.");
    const unitCents = variant?.priceCents ?? product.priceCents;
    if (unitCents == null || product.kind === "commission") throw new SiteError("This piece is priced by request. Send us a note instead.");
    if (input.qty < 1 || input.qty > MAX_QTY) throw new SiteError(`You can order up to ${MAX_QTY} at a time.`);
    const { whole, byVariant } = await availability(tx, product);
    const left = variant ? (whole == null ? null : (byVariant.get(variant.id) ?? 0)) : whole;
    if (left != null && left < input.qty) throw new SiteError(left === 0 ? "This one just found a home." : `There's only ${left} left.`);

    const ship = input.fulfilment === "ship";
    if (ship && !product.ships) throw new SiteError("This piece is pickup only.");
    if (!ship && !product.pickup) throw new SiteError("This piece ships only.");
    const shippingCents = ship ? product.shippingCents : 0;
    const online = Boolean(stripe) && !product.sample && unitCents * input.qty + shippingCents >= 50;
    if (ship && !online && input.address.length < 10) throw new SiteError("Add the address it should go to.");

    const customer = await customerFor(tx, input);
    const name = variant ? `${product.title}, ${variant.name}` : product.title;
    const order = await tx.order.create({
      data: {
        ref: newRef(),
        token: newToken(),
        requestKey: input.requestKey,
        customerId: customer.id,
        status: online ? "pending" : "requested",
        holdExpiresAt: online ? holdUntil() : null,
        fulfilment: ship ? "ship" : "pickup",
        shipTo: ship ? input.address : "",
        shippingCents,
        totalCents: unitCents * input.qty + shippingCents,
        currency: product.currency,
        notes: input.notes,
        sample: product.sample,
        items: { create: { productId: product.id, variantId: variant?.id ?? null, name, qty: input.qty, unitCents } },
      },
    });
    return { order, name, unitCents, shippingCents, qty: input.qty, replaced: own.map((o) => o.stripeSessionId), fresh: true };
  });

  for (const id of replaced) await closeCheckout(id);
  if (order.status !== "pending") {
    if (fresh) await notifyOrder(order.id, ["order_requested", "owner_order"]);
    return orderPath(order);
  }
  if (!stripe) throw new SiteError("Online payment isn't available right now. Send us a note instead.");
  if (order.stripeSessionId) return orderPath(order);

  const back = orderLink(order);
  const currency = order.currency.toLowerCase();
  try {
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        payment_method_types: ["card"],
        line_items: [{ quantity: qty, price_data: { currency, unit_amount: unitCents, product_data: { name } } }],
        ...(order.fulfilment === "ship"
          ? {
              shipping_address_collection: { allowed_countries: ["US", "MX"] },
              shipping_options: [{ shipping_rate_data: { type: "fixed_amount", display_name: "Shipping", fixed_amount: { amount: shippingCents, currency } } }],
            }
          : {}),
        client_reference_id: order.ref,
        metadata: { kind: "order", id: order.id },
        customer_email: input.email,
        expires_at: checkoutExpiry(order.holdExpiresAt),
        success_url: back,
        cancel_url: back,
      },
      { idempotencyKey: `order:${order.id}` },
    );
    if (!session.url) throw new Error("no checkout url");
    await db.order.update({ where: { id: order.id }, data: { stripeSessionId: session.id } });
    return session.url;
  } catch (err) {
    console.error("[order] checkout failed", err);
    await db.order.updateMany({ where: { id: order.id, status: "pending" }, data: { status: "expired", holdExpiresAt: null } });
    throw new SiteError("We couldn't open the payment page. Nothing was charged. Please try again.");
  }
}

// Takes the pieces off the shelf and marks the order paid, or reports that they are gone. The product row is locked throughout.
export async function settleOrder(id: string, paid: Prisma.OrderUpdateInput): Promise<"paid" | "already" | "gone"> {
  const items = await db.orderItem.findMany({ where: { orderId: id } });
  return db.$transaction(async (tx) => {
    const locked = new Map<string, ProductWithVariants>();
    for (const pid of [...new Set(items.map((i) => i.productId).filter((p): p is string => Boolean(p)))].sort()) locked.set(pid, await lockProduct(tx, pid));
    const order = await tx.order.findUniqueOrThrow({ where: { id } });
    if (order.paidAt) return "already";
    let ok = order.status !== "cancelled";
    for (const i of items) {
      const product = i.productId ? locked.get(i.productId) : undefined;
      if (!ok || !product || !tracksStock(product.kind)) continue;
      const { whole, byVariant } = await availability(tx, product, id);
      ok = (i.variantId ? (byVariant.get(i.variantId) ?? 0) : (whole ?? 0)) >= i.qty;
    }
    if (!ok) return "gone";
    for (const i of items) {
      const product = i.productId ? locked.get(i.productId) : undefined;
      if (!product || !tracksStock(product.kind)) continue;
      if (i.variantId) await tx.productVariant.update({ where: { id: i.variantId }, data: { stock: { decrement: i.qty } } });
      else await tx.product.update({ where: { id: product.id }, data: { stock: { decrement: i.qty } } });
    }
    await tx.order.update({ where: { id }, data: { ...paid, status: "paid", holdExpiresAt: null } });
    return "paid";
  });
}

// Puts the pieces of a paid order back on the shelf.
export async function restock(tx: Prisma.TransactionClient, orderId: string): Promise<void> {
  const items = await tx.orderItem.findMany({ where: { orderId }, include: { product: true } });
  for (const i of items) {
    if (!i.product || !tracksStock(i.product.kind)) continue;
    if (i.variantId) await tx.productVariant.update({ where: { id: i.variantId }, data: { stock: { increment: i.qty } } });
    else await tx.product.update({ where: { id: i.product.id }, data: { stock: { increment: i.qty } } });
  }
}

function addressFrom(session: Stripe.Checkout.Session): string {
  const s = session.collected_information?.shipping_details;
  if (!s?.address) return "";
  const a = s.address;
  return [s.name, a.line1, a.line2, [a.city, a.state, a.postal_code].filter(Boolean).join(" "), a.country].filter(Boolean).join(", ");
}

export async function recordOrderPaid(session: Stripe.Checkout.Session): Promise<void> {
  const id = session.metadata?.id;
  if (session.payment_status !== "paid" || !id) return;
  const order = await db.order.findUnique({ where: { id } });
  if (!order) return;
  const pi = intentId(session);
  const shipTo = addressFrom(session);
  const paid = { paidAt: new Date(), paidCents: session.amount_total ?? order.totalCents, paidMethod: "online", stripePaymentIntentId: pi, stripeSessionId: session.id, ...(shipTo ? { shipTo } : {}) };
  const outcome = await settleOrder(id, paid);
  if (outcome === "paid") await notifyOrder(id, ["order_paid", "owner_order"]);
  if (outcome === "gone") {
    const claimed = await db.order.updateMany({ where: { id, paidAt: null }, data: { ...paid, status: "cancelled", holdExpiresAt: null } });
    if (!claimed.count) return;
    const cents = await refundAll(pi);
    if (cents != null) await db.order.update({ where: { id }, data: { refundedAt: new Date(), refundedCents: cents } });
    await notifyOrder(id, ["payment_returned"], cents != null ? `Your full payment of ${money(cents, order.currency)} is on its way back to your card.` : "We'll return your payment and write to you when it's done.");
    await notifyOrder(id, ["owner_payment_issue"], cents != null ? "It was refunded in full automatically." : "The automatic refund FAILED. Please refund it in Stripe.");
  }
}

export async function syncOrder(o: { id: string; status: string; paidAt: Date | null; stripeSessionId: string; holdExpiresAt: Date | null }): Promise<string | null> {
  if (o.paidAt || o.status !== "pending") return null;
  try {
    const stripe = o.stripeSessionId ? await stripeClient() : null;
    const session = stripe ? await stripe.checkout.sessions.retrieve(o.stripeSessionId) : null;
    if (session?.payment_status === "paid") {
      await recordOrderPaid(session);
      return null;
    }
    if (session?.status === "open") return session.url;
  } catch (err) {
    console.error("[order] sync failed", err);
    return null;
  }
  if (!o.holdExpiresAt || o.holdExpiresAt <= new Date()) await db.order.updateMany({ where: { id: o.id, status: "pending" }, data: { status: "expired", holdExpiresAt: null } });
  return null;
}
