"use server";

import { redirect } from "next/navigation";
import type { InquiryStatus, Prisma, ProductKind, PublishStatus } from "@prisma/client";
import { db } from "@/lib/server/db";
import { requireAdmin, signIn, signOut } from "@/lib/server/auth";
import { clientIp } from "@/lib/server/env";
import { customerFor, newRef, newToken } from "@/lib/server/customers";
import { seatsLeft } from "@/lib/server/bookings";
import { restock, settleOrder } from "@/lib/server/orders";
import { deliverEmail, notifyBooking, notifyOrder } from "@/lib/server/messaging";
import { done, fail, ids, int, on, safeLink, str } from "@/lib/server/form";
import { deleteSetting, getBusiness, getConnections, saveConnections, writeSetting } from "@/lib/server/settings";
import { closeCheckout, refundAll, stripeClient } from "@/lib/server/stripe";
import { isTimezone, zonedToUtc } from "@/lib/dates";
import { isEmail, money, parseMoney, slugify } from "@/lib/format";
import { asArt, asColor, INQUIRY_LABEL, KIND_LABEL, PAID_METHODS, STATUS_LABEL } from "@/lib/options";
import { BUSINESS_DEFAULTS, FEATURE_DEFAULTS, WORDS_DEFAULTS } from "@/lib/site";
import { isTemplateKey } from "@/lib/templates";

// ---- Sign in ----

export async function login(fd: FormData) {
  const result = await signIn(str(fd, "email", 200), str(fd, "password", 200), await clientIp());
  if (result === "ok") redirect("/admin");
  fail(
    "/admin/login",
    result === "locked" ? "Too many tries. Wait 15 minutes and try again." : result === "unset" ? "Sign-in isn't set up yet. ADMIN_EMAILS and ADMIN_PASSWORD (10+ characters) must be set on the server." : "That email and password don't match.",
  );
}

export async function logout() {
  await signOut();
  redirect("/admin/login");
}

// ---- Shared ----

async function freeSlug(title: string, taken: (slug: string) => Promise<boolean>): Promise<string> {
  const base = slugify(title) || "piece";
  for (let i = 1; i < 50; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    if (!(await taken(slug))) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

const publishStatus = (fd: FormData): PublishStatus => {
  const s = str(fd, "status", 20);
  return s in STATUS_LABEL ? (s as PublishStatus) : "draft";
};
const currency = (fd: FormData) => (str(fd, "currency", 3) === "MXN" ? "MXN" : "USD");

// ---- Workshops ----

export async function saveWorkshop(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id", 40);
  const path = id ? `/admin/workshops/${id}` : "/admin/workshops/new";
  const title = str(fd, "title", 80);
  const timezone = isTimezone(str(fd, "timezone", 60)) ? str(fd, "timezone", 60) : BUSINESS_DEFAULTS.timezone;
  const startsAt = zonedToUtc(str(fd, "startsAt", 20), timezone);
  const endsAt = zonedToUtc(`${str(fd, "startsAt", 20).slice(0, 10)}T${str(fd, "endTime", 5)}`, timezone);
  const deadlineRaw = str(fd, "bookingDeadline", 20);
  const bookingDeadline = deadlineRaw ? zonedToUtc(deadlineRaw, timezone) : null;
  const priceCents = parseMoney(str(fd, "price", 20) || "0");
  if (title.length < 2) fail(path, "Give the workshop a name.");
  if (!startsAt) fail(path, "Pick the day and start time.");
  if (!endsAt || endsAt <= startsAt) fail(path, "The end time needs to be after the start time.");
  if (priceCents == null) fail(path, "Enter the price as a number, like 65. Use 0 for free.");
  if (bookingDeadline && bookingDeadline > startsAt) fail(path, "The last day to book needs to be before the workshop starts.");
  const data = {
    title,
    summary: str(fd, "summary", 200),
    description: str(fd, "description"),
    art: asArt(str(fd, "art", 20)),
    color: asColor(str(fd, "color", 20)),
    photoIds: ids(fd, "photoIds"),
    startsAt,
    endsAt,
    timezone,
    venue: str(fd, "venue", 120),
    address: str(fd, "address", 300),
    priceCents,
    currency: currency(fd),
    priceNote: str(fd, "priceNote", 120),
    capacity: int(fd, "capacity", 1, 500, 12),
    included: str(fd, "included", 1500),
    requirements: str(fd, "requirements", 1500),
    bookingDeadline,
    cancellationPolicy: str(fd, "cancellationPolicy", 1500),
    sample: on(fd, "sample"),
    status: publishStatus(fd),
  } satisfies Prisma.WorkshopUpdateInput;
  if (id) {
    await db.workshop.update({ where: { id }, data });
    done(path, data.status === "published" ? "Saved. It's on the site." : "Saved.");
  }
  const created = await db.workshop.create({ data: { ...data, slug: await freeSlug(title, async (slug) => Boolean(await db.workshop.findUnique({ where: { slug } }))) } });
  done(`/admin/workshops/${created.id}`, data.status === "published" ? "Your workshop is on the site." : "Draft saved. Change it to On the site when it's ready.");
}

export async function copyWorkshop(fd: FormData) {
  await requireAdmin();
  const from = await db.workshop.findUnique({ where: { id: str(fd, "id", 40) } });
  if (!from) fail("/admin/workshops", "That workshop is gone.");
  const copy = await db.workshop.create({ data: { ...from, id: undefined, createdAt: undefined, updatedAt: undefined, sample: false, status: "draft", bookingDeadline: null, slug: await freeSlug(from.title, async (slug) => Boolean(await db.workshop.findUnique({ where: { slug } }))) } });
  done(`/admin/workshops/${copy.id}`, "Here's a copy as a draft. Pick the new date and you're set.");
}

export async function deleteWorkshop(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id", 40);
  const path = `/admin/workshops/${id}`;
  if (await db.booking.count({ where: { workshopId: id, workshop: { sample: false } } })) fail(path, "This workshop has bookings, so it can't be deleted. Set it to Archived instead.");
  if (!on(fd, "sure")) fail(path, "Tick the box first to delete this workshop.");
  await db.$transaction([db.booking.deleteMany({ where: { workshopId: id, workshop: { sample: true } } }), db.workshop.deleteMany({ where: { id } })]);
  done("/admin/workshops", "Workshop deleted.");
}

// ---- Bookings ----

async function bookingByRef(ref: string) {
  const b = await db.booking.findUnique({ where: { ref }, include: { workshop: true } });
  if (!b) fail("/admin/bookings", "That booking is gone.");
  return b;
}

export async function addBooking(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "workshopId", 40);
  const path = `/admin/workshops/${id}`;
  const w = await db.workshop.findUnique({ where: { id } });
  if (!w) fail("/admin/workshops", "That workshop is gone.");
  const name = str(fd, "name", 80);
  const email = str(fd, "email", 160).toLowerCase();
  const seats = int(fd, "seats", 1, 50, 1);
  if (name.length < 2 || !isEmail(email)) fail(path, "A booking needs a name and an email.");
  const left = (await seatsLeft([w])).get(w.id) ?? 0;
  if (seats > left && !on(fd, "over")) fail(path, `Only ${left} seats left. Tick "Squeeze them in" to add them anyway.`);
  const b = await db.$transaction(async (tx) => {
    const customer = await customerFor(tx, { name, email, phone: str(fd, "phone", 30) });
    return tx.booking.create({ data: { ref: newRef(), token: newToken(), requestKey: newToken(), workshopId: w.id, customerId: customer.id, seats, status: "confirmed", amountCents: w.priceCents * seats, currency: w.currency, notes: str(fd, "notes", 1500) } });
  });
  if (on(fd, "tell")) await notifyBooking(b.id, ["booking_confirmed"]);
  done(path, `${name} is on the list.`);
}

export async function markBookingPaid(fd: FormData) {
  await requireAdmin();
  const b = await bookingByRef(str(fd, "ref", 20));
  const path = `/admin/bookings/${b.ref}`;
  if (on(fd, "undo")) {
    if (b.paidMethod === "online") fail(path, "This was paid online. Use Cancel and refund instead.");
    await db.booking.update({ where: { id: b.id }, data: { paidAt: null, paidCents: null, paidMethod: "" } });
    done(path, "Payment removed.");
  }
  const cents = parseMoney(str(fd, "amount", 20));
  const method = str(fd, "method", 20);
  if (b.paidAt) fail(path, "This booking is already marked paid.");
  if (cents == null) fail(path, "Enter how much was paid.");
  if (b.status !== "confirmed") fail(path, "Only a confirmed booking can be marked paid.");
  await db.booking.update({ where: { id: b.id }, data: { paidAt: new Date(), paidCents: cents, paidMethod: (PAID_METHODS as readonly string[]).includes(method) ? method : "other" } });
  done(path, "Payment recorded.");
}

// Sends a full refund when it was paid online. A refund Stripe refuses stops the cancellation, so nothing is half done.
async function refundIfOnline(path: string, row: { paidMethod: string; refundedAt: Date | null; stripePaymentIntentId: string }, wanted: boolean): Promise<number | null> {
  if (!wanted || row.paidMethod !== "online" || row.refundedAt) return null;
  const cents = await refundAll(row.stripePaymentIntentId);
  if (cents == null) fail(path, "Stripe couldn't refund this one, so nothing was changed. Check it in your Stripe account.");
  return cents;
}

export async function cancelBooking(fd: FormData) {
  await requireAdmin();
  const b = await bookingByRef(str(fd, "ref", 20));
  const path = `/admin/bookings/${b.ref}`;
  if (b.status === "cancelled") fail(path, "This booking is already cancelled.");
  const cents = await refundIfOnline(path, b, on(fd, "refund"));
  await db.booking.update({ where: { id: b.id }, data: { status: "cancelled", holdExpiresAt: null, ...(cents != null ? { refundedAt: new Date(), refundedCents: cents } : {}) } });
  if (b.status === "pending") await closeCheckout(b.stripeSessionId);
  if (on(fd, "tell")) await notifyBooking(b.id, ["booking_cancelled"], cents != null ? `Your refund of ${money(cents, b.currency)} is on its way back to your card.` : "");
  done(path, cents != null ? "Cancelled and refunded. The seats are open again." : "Cancelled. The seats are open again.");
}

export async function saveBookingNotes(fd: FormData) {
  await requireAdmin();
  const b = await bookingByRef(str(fd, "ref", 20));
  await db.booking.update({ where: { id: b.id }, data: { adminNotes: str(fd, "adminNotes") } });
  done(`/admin/bookings/${b.ref}`, "Notes saved.");
}

export async function removeWaitlist(fd: FormData) {
  await requireAdmin();
  await db.waitlistEntry.deleteMany({ where: { id: str(fd, "id", 40) } });
  done(`/admin/workshops/${str(fd, "workshopId", 40)}`, "Taken off the waitlist.");
}

// ---- Handmade goods ----

export async function saveProduct(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id", 40);
  const path = id ? `/admin/goods/${id}` : "/admin/goods/new";
  const title = str(fd, "title", 80);
  const kindRaw = str(fd, "kind", 20);
  const kind = (kindRaw in KIND_LABEL ? kindRaw : "one_of_a_kind") as ProductKind;
  const priceRaw = str(fd, "price", 20);
  const priceCents = priceRaw ? parseMoney(priceRaw) : null;
  const shippingCents = parseMoney(str(fd, "shipping", 20) || "0");
  const pickup = on(fd, "pickup");
  const ships = on(fd, "ships");
  if (title.length < 2) fail(path, "Give the piece a name.");
  if (priceRaw && priceCents == null) fail(path, "Enter the price as a number, like 48.");
  if (shippingCents == null) fail(path, "Enter the shipping cost as a number, like 12.");
  if (!pickup && !ships) fail(path, "Pick at least one way it can get to people: pickup or shipping.");

  // Option rows arrive as three matching lists.
  const [vid, vname, vprice, vstock] = ["vId", "vName", "vPrice", "vStock"].map((k) => fd.getAll(k).map((v) => String(v).trim().slice(0, 80)));
  const variants = vname.flatMap((name, i) => (name ? [{ id: vid[i] ?? "", name, priceRaw: vprice[i] ?? "", stock: Math.max(0, Number.parseInt(vstock[i] ?? "1", 10) || 0), sort: i }] : []));
  if (variants.some((v) => v.priceRaw && parseMoney(v.priceRaw) == null)) fail(path, "One of the option prices isn't a number.");

  const data = {
    title,
    collection: str(fd, "collection", 80),
    summary: str(fd, "summary", 200),
    description: str(fd, "description"),
    kind,
    art: asArt(str(fd, "art", 20)),
    color: asColor(str(fd, "color", 20)),
    photoIds: ids(fd, "photoIds"),
    priceCents,
    currency: currency(fd),
    stock: int(fd, "stock", 0, 9999, kind === "one_of_a_kind" ? 1 : 0),
    leadTime: str(fd, "leadTime", 80),
    pickup,
    ships,
    shippingCents,
    featured: on(fd, "featured"),
    sort: int(fd, "sort", 0, 999, 0),
    sample: on(fd, "sample"),
    status: publishStatus(fd),
  } satisfies Prisma.ProductUpdateInput;

  const saved = await db.$transaction(async (tx) => {
    const product = id
      ? await tx.product.update({ where: { id }, data })
      : await tx.product.create({ data: { ...data, slug: await freeSlug(title, async (slug) => Boolean(await tx.product.findUnique({ where: { slug } }))) } });
    const keep = variants.map((v) => v.id).filter(Boolean);
    await tx.productVariant.deleteMany({ where: { productId: product.id, id: { notIn: keep } } });
    for (const v of variants) {
      const row = { name: v.name, priceCents: v.priceRaw ? parseMoney(v.priceRaw) : null, stock: v.stock, sort: v.sort };
      if (v.id) await tx.productVariant.updateMany({ where: { id: v.id, productId: product.id }, data: row });
      else await tx.productVariant.create({ data: { ...row, productId: product.id } });
    }
    return product;
  });
  done(`/admin/goods/${saved.id}`, data.status === "published" ? "Saved. It's on the site." : "Saved.");
}

export async function deleteProduct(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id", 40);
  if (!on(fd, "sure")) fail(`/admin/goods/${id}`, "Tick the box first to delete this piece.");
  if (await db.order.count({ where: { status: "pending", holdExpiresAt: { gt: new Date() }, items: { some: { productId: id } } } })) fail(`/admin/goods/${id}`, "Someone is paying for this right now. Try again in half an hour.");
  await db.product.deleteMany({ where: { id } });
  done("/admin/goods", "Piece deleted. Past orders keep their record of it.");
}

// ---- Orders ----

async function orderByRef(ref: string) {
  const o = await db.order.findUnique({ where: { ref } });
  if (!o) fail("/admin/orders", "That order is gone.");
  return o;
}

export async function markOrderPaid(fd: FormData) {
  await requireAdmin();
  const o = await orderByRef(str(fd, "ref", 20));
  const path = `/admin/orders/${o.ref}`;
  const cents = parseMoney(str(fd, "amount", 20));
  const method = str(fd, "method", 20);
  if (cents == null) fail(path, "Enter how much was paid.");
  const outcome = await settleOrder(o.id, { paidAt: new Date(), paidCents: cents, paidMethod: (PAID_METHODS as readonly string[]).includes(method) ? method : "other" });
  if (outcome === "already") fail(path, "This order is already paid.");
  if (outcome === "gone") fail(path, "There aren't enough of these left. Add stock on the piece first, then try again.");
  await closeCheckout(o.stripeSessionId);
  if (on(fd, "tell")) await notifyOrder(o.id, ["order_paid"]);
  done(path, "Payment recorded and the stock is updated.");
}

export async function setOrder(fd: FormData) {
  await requireAdmin();
  const o = await orderByRef(str(fd, "ref", 20));
  const path = `/admin/orders/${o.ref}`;
  const to = str(fd, "to", 20);
  if (to === "fulfilled") {
    if (o.status !== "paid") fail(path, "Mark it paid first.");
    await db.order.update({ where: { id: o.id }, data: { status: "fulfilled" } });
    done(path, "Marked as handed over.");
  }
  if (to === "cancelled") {
    if (o.status === "cancelled") fail(path, "This order is already cancelled.");
    const cents = await refundIfOnline(path, o, on(fd, "refund"));
    await db.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({ where: { id: o.id, status: o.status }, data: { status: "cancelled", holdExpiresAt: null, ...(cents != null ? { refundedAt: new Date(), refundedCents: cents } : {}) } });
      if (changed.count && o.paidAt && on(fd, "restock")) await restock(tx, o.id);
    });
    if (o.status === "pending") await closeCheckout(o.stripeSessionId);
    done(path, cents != null ? "Cancelled and refunded." : "Order cancelled.");
  }
  await db.order.update({ where: { id: o.id }, data: { adminNotes: str(fd, "adminNotes") } });
  done(path, "Notes saved.");
}

// ---- Messages from the site ----

export async function saveInquiry(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id", 40);
  const status = str(fd, "status", 20);
  await db.inquiry.update({ where: { id }, data: { adminNotes: str(fd, "adminNotes"), ...(status in INQUIRY_LABEL ? { status: status as InquiryStatus } : {}) } });
  done(`/admin/inquiries/${id}`, "Saved.");
}

// ---- Photos, words and kind words ----

export async function savePhoto(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id", 40);
  if (on(fd, "delete")) {
    await db.$transaction([
      db.$executeRaw`UPDATE "Workshop" SET "photoIds" = array_remove("photoIds", ${id})`,
      db.$executeRaw`UPDATE "Product" SET "photoIds" = array_remove("photoIds", ${id})`,
      db.media.deleteMany({ where: { id } }),
    ]);
    done("/admin/photos", "Photo deleted everywhere it was used.");
  }
  await db.media.update({ where: { id }, data: { alt: str(fd, "alt", 200), inGallery: on(fd, "inGallery"), sort: int(fd, "sort", 0, 999, 0) } });
  done("/admin/photos", "Photo saved.");
}

export async function saveWords(fd: FormData) {
  await requireAdmin();
  const words = Object.fromEntries(Object.keys(WORDS_DEFAULTS).map((k) => [k, k.endsWith("PhotoId") ? (ids(fd, k)[0] ?? "") : str(fd, k) || WORDS_DEFAULTS[k as keyof typeof WORDS_DEFAULTS]]));
  await writeSetting("words", words);
  await writeSetting("announcement", { on: on(fd, "newsOn"), text: str(fd, "newsText", 160), linkLabel: str(fd, "newsLabel", 40), link: safeLink(str(fd, "newsLink", 300), true) });
  done("/admin/words", "Saved. The site is updated.");
}

export async function saveTestimonial(fd: FormData) {
  await requireAdmin();
  const path = "/admin/words";
  const id = str(fd, "id", 40);
  if (on(fd, "delete")) {
    await db.testimonial.deleteMany({ where: { id } });
    done(path, "Removed.");
  }
  const data = { quote: str(fd, "quote", 500), name: str(fd, "name", 80), context: str(fd, "context", 80), visible: on(fd, "visible") };
  if (data.quote.length < 3 || !data.name) fail(path, "Add their words and their name.");
  if (id) await db.testimonial.update({ where: { id }, data });
  else await db.testimonial.create({ data });
  done(path, "Kind words saved.");
}

// ---- Emails, connections and settings ----

export async function saveTemplate(fd: FormData) {
  await requireAdmin();
  const key = str(fd, "key", 40);
  if (!isTemplateKey(key)) fail("/admin/messages", "Unknown message.");
  if (on(fd, "reset")) {
    await deleteSetting(`tpl:${key}`);
    done("/admin/messages", "Back to the original wording.");
  }
  await writeSetting(`tpl:${key}`, { subject: str(fd, "subject", 200), body: str(fd, "body") });
  done("/admin/messages", "Wording saved.");
}

export async function saveStripe(fd: FormData) {
  await requireAdmin();
  const path = "/admin/connections";
  if (on(fd, "disconnect")) {
    await saveConnections({ stripeSecretKey: "", stripeWebhookSecret: "" });
    done(path, "Stripe is disconnected. Bookings still work, and people pay you directly.");
  }
  const key = str(fd, "stripeSecretKey", 300);
  const hook = str(fd, "stripeWebhookSecret", 300);
  if (key && !/^(sk|rk)_(test|live)_[A-Za-z0-9]+$/.test(key)) fail(path, "That doesn't look like a Stripe secret key. It starts with sk_live_, sk_test_ or rk_live_.");
  if (hook && !hook.startsWith("whsec_")) fail(path, "A Stripe signing secret starts with whsec_.");
  if (!key && !hook) fail(path, "Paste your Stripe secret key first.");
  await saveConnections({ ...(key ? { stripeSecretKey: key } : {}), ...(hook ? { stripeWebhookSecret: hook } : {}) });
  // Prove the key works before anyone relies on it.
  let problem = "";
  try {
    await (await stripeClient())?.checkout.sessions.list({ limit: 1 });
  } catch (err) {
    problem = err instanceof Error ? err.message.slice(0, 160) : "unknown error";
  }
  if (problem) fail(path, `Saved, but Stripe turned the key down: ${problem}`);
  done(path, "Stripe is connected. People can pay by card now.");
}

export async function saveEmail(fd: FormData) {
  const session = await requireAdmin();
  const path = "/admin/connections";
  if (on(fd, "disconnect")) {
    await saveConnections({ resendKey: "" });
    done(path, "Email is disconnected.");
  }
  if (on(fd, "test")) {
    const biz = await getBusiness();
    const c = await getConnections();
    if (!c.resendKey || !c.emailFrom) fail(path, "Save the key and the From address first.");
    const out = await deliverEmail(session.email, `Test from ${biz.name}`, "It works. Emails from your website are on.", "test");
    if (out.status === "sent") done(path, `Test sent to ${session.email}.`);
    fail(path, `That didn't send: ${out.error || "unknown error"}`);
  }
  const key = str(fd, "resendKey", 300);
  const from = str(fd, "emailFrom", 200);
  if (key && !key.startsWith("re_")) fail(path, "A Resend key starts with re_.");
  if (from && !/[^\s@<]+@[^\s@]+\.[^\s@>]+/.test(from)) fail(path, "The From address needs an email in it.");
  await saveConnections({ ...(key ? { resendKey: key } : {}), ...(from ? { emailFrom: from } : {}) });
  done(path, "Saved. Send yourself a test.");
}

export async function saveSettings(fd: FormData) {
  await requireAdmin();
  const path = "/admin/settings";
  const email = str(fd, "email", 160);
  const alertEmail = str(fd, "alertEmail", 160);
  if ((email && !isEmail(email)) || (alertEmail && !isEmail(alertEmail))) fail(path, "One of those emails doesn't look right.");
  const timezone = str(fd, "timezone", 60);
  await writeSetting("business", {
    name: str(fd, "name", 60) || BUSINESS_DEFAULTS.name,
    tagline: str(fd, "tagline", 120) || BUSINESS_DEFAULTS.tagline,
    founderName: str(fd, "founderName", 60),
    email,
    phone: str(fd, "phone", 30),
    location: str(fd, "location", 120),
    instagramUrl: safeLink(str(fd, "instagramUrl", 300)),
    timezone: isTimezone(timezone) ? timezone : BUSINESS_DEFAULTS.timezone,
    alertEmail,
    logoId: ids(fd, "logoId")[0] ?? "",
    paymentNote: str(fd, "paymentNote", 300),
    cancellationPolicy: str(fd, "cancellationPolicy", 1500),
    searchable: on(fd, "searchable"),
  });
  await writeSetting("features", Object.fromEntries(Object.keys(FEATURE_DEFAULTS).map((k) => [k, on(fd, `f_${k}`)])));
  done(path, "Saved. The site is updated.");
}

// Removes every example workshop and piece, plus any try-out bookings and orders made on them.
export async function clearExamples() {
  await requireAdmin();
  await db.$transaction([
    db.booking.deleteMany({ where: { workshop: { sample: true } } }),
    db.workshop.deleteMany({ where: { sample: true } }),
    db.order.deleteMany({ where: { sample: true } }),
    db.product.deleteMany({ where: { sample: true } }),
  ]);
  done("/admin", "The examples are gone. The site is all yours.");
}
