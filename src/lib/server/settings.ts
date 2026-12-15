import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { open, seal } from "./secrets";
import { ANNOUNCEMENT_DEFAULTS, BUSINESS_DEFAULTS, FEATURE_DEFAULTS, WORDS_DEFAULTS, merge, type Announcement, type Business, type Features, type Words } from "../site";

export async function readSetting(key: string): Promise<unknown> {
  return (await db.setting.findUnique({ where: { key } }))?.value ?? null;
}

export async function writeSetting(key: string, value: unknown): Promise<void> {
  const json = value as Prisma.InputJsonValue;
  await db.setting.upsert({ where: { key }, create: { key, value: json }, update: { value: json } });
}

export async function deleteSetting(key: string): Promise<void> {
  await db.setting.deleteMany({ where: { key } });
}

// One read per request; if the database is unreachable the public pages still render from defaults.
const readAll = cache(async (): Promise<Record<string, unknown>> => {
  try {
    const rows = await db.setting.findMany({ where: { key: { in: ["business", "features", "announcement", "words"] } } });
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  } catch (err) {
    console.error("[settings] read failed", err);
    return {};
  }
});

export const getBusiness = async (): Promise<Business> => merge(BUSINESS_DEFAULTS, (await readAll()).business);
export const getFeatures = async (): Promise<Features> => merge(FEATURE_DEFAULTS, (await readAll()).features);
export const getAnnouncement = async (): Promise<Announcement> => merge(ANNOUNCEMENT_DEFAULTS, (await readAll()).announcement);
export const getWords = async (): Promise<Words> => merge(WORDS_DEFAULTS, (await readAll()).words);

// ---- Connections: Stripe (cards) and Resend (email) ----

export type Connections = { stripeSecretKey: string; stripeWebhookSecret: string; resendKey: string; emailFrom: string };
const SECRET_FIELDS = ["stripeSecretKey", "stripeWebhookSecret", "resendKey"] as const;

export async function getConnections(): Promise<Connections> {
  const out: Connections = { stripeSecretKey: "", stripeWebhookSecret: "", resendKey: "", emailFrom: "" };
  const saved = ((await readSetting("connections")) ?? {}) as Record<string, unknown>;
  for (const f of SECRET_FIELDS) out[f] = open(saved[f]);
  if (typeof saved.emailFrom === "string") out.emailFrom = saved.emailFrom;
  return out;
}

// Merges a partial update. An empty string clears a field; undefined leaves it alone.
export async function saveConnections(patch: Partial<Connections>): Promise<void> {
  const next = { ...(((await readSetting("connections")) ?? {}) as Record<string, unknown>) };
  for (const f of SECRET_FIELDS) {
    const v = patch[f];
    if (v === undefined) continue;
    if (v === "") delete next[f];
    else next[f] = seal(v);
  }
  if (patch.emailFrom !== undefined) next.emailFrom = patch.emailFrom;
  await writeSetting("connections", next);
}
