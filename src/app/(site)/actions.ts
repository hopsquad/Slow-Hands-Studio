"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { clientIp } from "@/lib/server/env";
import { allow } from "@/lib/server/ratelimit";
import { SiteError, startBooking } from "@/lib/server/bookings";
import { startOrder } from "@/lib/server/orders";
import { customerFor, subscribe } from "@/lib/server/customers";
import { notifyInquiry, notifyWaitlist } from "@/lib/server/messaging";
import { getFeatures } from "@/lib/server/settings";
import { isYmd } from "@/lib/dates";

export type FormState = { n: number; error?: string; field?: string; ok?: string; values?: Record<string, string> };

const MINUTE = 60_000;
const name = z.string().trim().min(2, "What's your name?").max(80);
const email = z.string().trim().max(160).email("That email doesn't look right.");
const phone = z.string().trim().max(30).regex(/^[\d\s()+.-]*$/, "That phone number doesn't look right.");
const notes = z.string().trim().max(1500);
const count = z.coerce.number().int();
const key = z.string().uuid();

function typed(fd: FormData): Record<string, string> {
  return Object.fromEntries([...fd.entries()].filter((e): e is [string, string] => typeof e[1] === "string" && !e[0].startsWith("$")).map(([k, v]) => [k, v.slice(0, 2000)]));
}

// Runs one public form: spam trap, rate limit, validation, then the work. Typed answers come back with any error.
async function handle<T>(prev: FormState, fd: FormData, opts: { bucket: string; max: number; schema: z.ZodType<T>; run: (data: T) => Promise<{ ok?: string; go?: string }> }): Promise<FormState> {
  const values = typed(fd);
  const n = prev.n + 1;
  if (values.company) return { n, ok: "Thank you." }; // only bots fill the hidden field
  const fail = (error: string, field?: string): FormState => ({ n, error, field, values: { ...values, requestKey: randomUUID() } });
  const ip = await clientIp();
  if (!allow(opts.bucket, ip, opts.max, 10 * MINUTE) || !allow(`${opts.bucket}-day`, ip, opts.max * 4, 24 * 60 * MINUTE)) return fail("That's a lot of tries in a row. Give it a few minutes and try again.");
  const parsed = opts.schema.safeParse(values);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return fail(issue?.message ?? "Check the form and try again.", String(issue?.path[0] ?? ""));
  }
  let result: { ok?: string; go?: string };
  try {
    result = await opts.run(parsed.data);
  } catch (err) {
    if (err instanceof SiteError) return fail(err.message);
    console.error(`[form ${opts.bucket}]`, err);
    return fail("Something went wrong on our side. Nothing was charged. Please try again.");
  }
  if (result.go) redirect(result.go);
  return { n, ok: result.ok };
}

const off = () => {
  throw new SiteError("This isn't open right now. Send us a note instead.");
};

export async function bookWorkshop(prev: FormState, fd: FormData): Promise<FormState> {
  return handle(prev, fd, {
    bucket: "book",
    max: 8,
    schema: z.object({ slug: z.string().max(80), requestKey: key, name, email, phone, seats: count, notes }),
    run: async (d) => {
      if (!(await getFeatures()).workshops) off();
      return { go: await startBooking(d) };
    },
  });
}

export async function joinWaitlist(prev: FormState, fd: FormData): Promise<FormState> {
  return handle(prev, fd, {
    bucket: "wait",
    max: 6,
    schema: z.object({ slug: z.string().max(80), name, email, seats: count.min(1).max(6) }),
    run: async (d) => {
      if (!(await getFeatures()).waitlist) off();
      const w = await db.workshop.findFirst({ where: { slug: d.slug, status: "published", startsAt: { gt: new Date() } }, select: { id: true } });
      if (!w) throw new SiteError("That workshop has wrapped up.");
      const address = d.email.toLowerCase();
      const before = await db.waitlistEntry.findUnique({ where: { workshopId_email: { workshopId: w.id, email: address } } });
      await db.waitlistEntry.upsert({ where: { workshopId_email: { workshopId: w.id, email: address } }, create: { workshopId: w.id, name: d.name, email: address, seats: d.seats }, update: { seats: d.seats } });
      if (!before) await notifyWaitlist(w.id, d.name, address);
      return { ok: "You're on the list. If a seat opens up, we'll write to you." };
    },
  });
}

export async function orderPiece(prev: FormState, fd: FormData): Promise<FormState> {
  return handle(prev, fd, {
    bucket: "order",
    max: 8,
    schema: z.object({
      slug: z.string().max(80),
      requestKey: key,
      variantId: z.string().max(40).default(""),
      qty: count,
      fulfilment: z.enum(["pickup", "ship"]),
      address: z.string().trim().max(300).default(""),
      name,
      email,
      phone,
      notes,
    }),
    run: async (d) => {
      if (!(await getFeatures()).goods) off();
      return { go: await startOrder(d) };
    },
  });
}

export async function sendInquiry(prev: FormState, fd: FormData): Promise<FormState> {
  return handle(prev, fd, {
    bucket: "inquiry",
    max: 5,
    schema: z.object({
      kind: z.enum(["private_event", "commission", "contact"]),
      name,
      email,
      phone: phone.default(""),
      eventDate: z.string().max(10).default(""),
      guests: z.union([z.literal(""), count.min(1, "How many people, roughly?").max(500, "That's a big party. Tell us more in the message.")]).default(""),
      location: z.string().trim().max(160).default(""),
      topic: z.string().trim().max(120).default(""),
      message: z.string().trim().min(2, "Write us a line or two.").max(3000),
    }),
    run: async (d) => {
      if (d.kind === "private_event" && !(await getFeatures()).privateEvents) off();
      const inquiry = await db.$transaction(async (tx) => {
        const customer = await customerFor(tx, d);
        return tx.inquiry.create({
          data: { kind: d.kind, customerId: customer.id, eventDate: isYmd(d.eventDate) ? d.eventDate : "", guests: d.guests === "" ? null : d.guests, location: d.location, topic: d.topic, message: d.message },
        });
      });
      await notifyInquiry(inquiry.id);
      return { ok: "Got it, thank you. We'll write back soon." };
    },
  });
}

export async function joinNewsletter(prev: FormState, fd: FormData): Promise<FormState> {
  return handle(prev, fd, {
    bucket: "news",
    max: 5,
    schema: z.object({ email }),
    run: async (d) => {
      if (!(await getFeatures()).newsletter) off();
      await subscribe(d.email, "site");
      return { ok: "You're on the good things list. Talk soon." };
    },
  });
}

export async function unsubscribe(fd: FormData): Promise<void> {
  const token = String(fd.get("token") ?? "").slice(0, 80);
  await db.subscriber.updateMany({ where: { token }, data: { unsubscribedAt: new Date() } });
  redirect("/unsubscribe?done=1");
}
