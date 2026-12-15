import { randomBytes, randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { makeRef } from "../format";

export const newToken = () => randomBytes(20).toString("hex");
export const newRef = () => makeRef((n) => randomInt(n));

// One row per email. Details typed on a public form fill gaps but never overwrite what is already saved.
export async function customerFor(tx: Prisma.TransactionClient, input: { name: string; email: string; phone: string }) {
  const email = input.email.toLowerCase();
  const found = await tx.customer.findUnique({ where: { email } });
  if (!found) return tx.customer.upsert({ where: { email }, create: { email, name: input.name, phone: input.phone }, update: {} });
  if (!found.phone && input.phone) return tx.customer.update({ where: { id: found.id }, data: { phone: input.phone } });
  return found;
}

export async function subscribe(email: string, source: string): Promise<void> {
  await db.subscriber.upsert({
    where: { email: email.toLowerCase() },
    create: { email: email.toLowerCase(), token: newToken(), source },
    update: { unsubscribedAt: null },
  });
}
