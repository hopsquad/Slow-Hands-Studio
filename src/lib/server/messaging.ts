import { db } from "./db";
import { appUrl } from "./env";
import { getBusiness, getConnections, readSetting } from "./settings";
import { fullDate, readYmd, timeRange } from "../dates";
import { firstName, money } from "../format";
import { INQUIRY_KIND_LABEL } from "../options";
import { mergeTemplate, render, TEMPLATES, type Template, type TemplateKey } from "../templates";

export async function getTemplate(key: TemplateKey): Promise<Template> {
  try {
    return mergeTemplate(key, await readSetting(`tpl:${key}`));
  } catch {
    return TEMPLATES[key];
  }
}

type Ticket = { ref: string; token: string };
export const bookingPath = (b: Ticket) => `/b/${b.ref}?t=${b.token}`;
export const orderPath = (o: Ticket) => `/o/${o.ref}?t=${o.token}`;
// Full links are for emails and Stripe; redirects inside the site use the path, whatever domain the guest came in on.
export const bookingLink = (b: Ticket) => `${appUrl()}${bookingPath(b)}`;
export const orderLink = (o: Ticket) => `${appUrl()}${orderPath(o)}`;

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function toHtml(body: string, business: string): string {
  const linked = escapeHtml(body).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#94492B">$1</a>');
  return `<div style="background:#FAF5EA;padding:32px 16px"><div style="max-width:540px;margin:0 auto;background:#fff;border-radius:20px;padding:32px;font-family:Georgia,serif;font-size:17px;line-height:1.6;color:#392E28"><p style="margin:0 0 20px;font-size:22px;font-style:italic;color:#94492B">${escapeHtml(business)}</p>${linked.replace(/\n/g, "<br>")}</div></div>`;
}

type Outcome = { status: "sent" | "logged" | "failed"; error: string };

// With no email provider connected the message is saved to the log and nothing is sent.
export async function deliverEmail(to: string, subject: string, body: string, template: string, about = ""): Promise<Outcome> {
  let outcome: Outcome = { status: "logged", error: "" };
  const [c, biz] = await Promise.all([getConnections(), getBusiness()]);
  if (c.resendKey && c.emailFrom) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${c.resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: c.emailFrom, to: [to], subject, text: body, html: toHtml(body, biz.name), ...(biz.email ? { reply_to: biz.email } : {}) }),
        signal: AbortSignal.timeout(10_000),
      });
      outcome = res.ok ? { status: "sent", error: "" } : { status: "failed", error: `Resend ${res.status}: ${(await res.text()).slice(0, 300)}` };
    } catch (err) {
      outcome = { status: "failed", error: err instanceof Error ? err.message : "send failed" };
    }
  }
  await db.message.create({ data: { to, template, about, subject: subject.slice(0, 300), body, status: outcome.status, error: outcome.error.slice(0, 500) } });
  return outcome;
}

async function send(key: TemplateKey, to: string, vars: Record<string, string>) {
  if (!to) return;
  const tpl = await getTemplate(key);
  await deliverEmail(to, render(tpl.subject, vars), render(tpl.body, vars), key, vars.ref ?? "");
}

// The senders below never throw: a messaging problem must not undo a booking, an order or an admin action.
async function quietly(what: string, run: () => Promise<void>) {
  try {
    await run();
  } catch (err) {
    console.error(`[messaging] ${what} failed`, err);
  }
}

export const notifyBooking = (id: string, keys: TemplateKey[], payment?: string) =>
  quietly(`booking ${keys.join(",")}`, async () => {
    const b = await db.booking.findUnique({ where: { id }, include: { customer: true, workshop: true } });
    if (!b) return;
    const biz = await getBusiness();
    const w = b.workshop;
    const total = money(b.amountCents, b.currency);
    const vars = {
      ref: b.ref,
      title: w.title,
      date: fullDate(w.startsAt, w.timezone),
      time: timeRange(w.startsAt, w.endsAt, w.timezone),
      place: [w.venue, w.address].filter(Boolean).join(", "),
      seats: String(b.seats),
      total,
      payment: payment ?? (b.paidAt ? `Paid: ${money(b.paidCents, b.currency)}` : b.amountCents ? `Total: ${total}. ${biz.paymentNote}` : ""),
      note: b.notes,
      business: biz.name,
    };
    for (const key of keys) {
      const owner = TEMPLATES[key].to === "owner";
      await send(key, owner ? biz.alertEmail : b.customer.email, {
        ...vars,
        name: owner ? b.customer.name : firstName(b.customer.name),
        link: owner ? `${appUrl()}/admin/bookings/${b.ref}` : bookingLink(b),
        ...(owner && payment === undefined ? { payment: b.paidAt ? `Paid ${money(b.paidCents, b.currency)} online.` : b.amountCents ? `${total} still to collect.` : "Free workshop." } : {}),
      });
    }
  });

export const notifyOrder = (id: string, keys: TemplateKey[], payment?: string) =>
  quietly(`order ${keys.join(",")}`, async () => {
    const o = await db.order.findUnique({ where: { id }, include: { customer: true, items: true } });
    if (!o) return;
    const biz = await getBusiness();
    const how = o.fulfilment === "ship" ? `Shipping to: ${o.shipTo || "address to confirm"}` : "Pickup. We'll write to you with the details.";
    const vars = {
      ref: o.ref,
      title: o.items.map((i) => (i.qty > 1 ? `${i.name} (${i.qty})` : i.name)).join(", "),
      total: money(o.totalCents, o.currency),
      payment: payment ?? (o.paidAt ? "Paid online." : "Not paid yet."),
      note: how,
      business: biz.name,
    };
    for (const key of keys) {
      const owner = TEMPLATES[key].to === "owner";
      await send(key, owner ? biz.alertEmail : o.customer.email, {
        ...vars,
        name: owner ? o.customer.name : firstName(o.customer.name),
        note: owner && o.notes ? `${how}\n${o.notes}` : how,
        link: owner ? `${appUrl()}/admin/orders/${o.ref}` : orderLink(o),
      });
    }
  });

export const notifyInquiry = (id: string) =>
  quietly("inquiry", async () => {
    const q = await db.inquiry.findUnique({ where: { id }, include: { customer: true } });
    if (!q) return;
    const biz = await getBusiness();
    const note = [
      `About: ${INQUIRY_KIND_LABEL[q.kind]}${q.topic ? `, ${q.topic}` : ""}`,
      q.eventDate ? `Date: ${readYmd(q.eventDate)}` : "",
      q.guests ? `Guests: ${q.guests}` : "",
      q.location ? `Where: ${q.location}` : "",
      q.message,
    ]
      .filter(Boolean)
      .join("\n");
    await send("inquiry_received", q.customer.email, { name: firstName(q.customer.name), note, business: biz.name });
    await send("owner_inquiry", biz.alertEmail, { name: q.customer.name, note: `${note}\n\n${q.customer.email} ${q.customer.phone}`.trim(), link: `${appUrl()}/admin/inquiries/${q.id}`, business: biz.name });
  });

export const notifyWaitlist = (workshopId: string, name: string, email: string) =>
  quietly("waitlist", async () => {
    const w = await db.workshop.findUnique({ where: { id: workshopId } });
    if (!w) return;
    const biz = await getBusiness();
    await send("waitlist_joined", email, { name: firstName(name), title: w.title, date: fullDate(w.startsAt, w.timezone), business: biz.name });
  });
