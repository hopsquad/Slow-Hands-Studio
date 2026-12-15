import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminEmails, authSecret } from "./env";
import { db } from "./db";

const COOKIE = "sh_admin";
const SESSION_DAYS = 30;
const LOCK_WINDOW_MS = 15 * 60 * 1000;
const LOCK_AFTER = 8;

function sign(payload: string): string {
  return createHmac("sha256", authSecret()).update(payload).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  // Compare against itself on a length mismatch so timing does not leak the length.
  if (x.length !== y.length) {
    timingSafeEqual(x, x);
    return false;
  }
  return timingSafeEqual(x, y);
}

export type Session = { email: string };

export async function getSession(): Promise<Session | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot < 1) return null;
  const payload = raw.slice(0, dot);
  if (!safeEqual(raw.slice(dot + 1), sign(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { email?: string; exp?: number };
    if (!data.email || !data.exp || data.exp < Date.now()) return null;
    // An email removed from ADMIN_EMAILS loses access at once.
    if (!adminEmails().includes(data.email)) return null;
    return { email: data.email };
  } catch {
    return null;
  }
}

// Every admin page, action and route calls this; the layout alone does not protect actions.
export async function requireAdmin(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function signIn(email: string, password: string, ip: string): Promise<"ok" | "bad" | "locked" | "unset"> {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (expected.length < 10 || adminEmails().length === 0) return "unset";

  const since = new Date(Date.now() - LOCK_WINDOW_MS);
  const fails = await db.loginAttempt.count({ where: { ip, ok: false, createdAt: { gte: since } } });
  if (fails >= LOCK_AFTER) return "locked";

  const emailOk = adminEmails().includes(email.trim().toLowerCase());
  const passOk = safeEqual(password, expected);
  const ok = emailOk && passOk;
  await db.loginAttempt.create({ data: { ip, ok } });
  if (!ok) return "bad";

  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ email: email.trim().toLowerCase(), exp })).toString("base64url");
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  // Keep the table small.
  await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } });
  return "ok";
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
