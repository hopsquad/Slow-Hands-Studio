import { headers } from "next/headers";

// Public base URL. On Railway the stock domain works with no APP_URL set.
export function appUrl(): string {
  const explicit = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (explicit) return explicit;
  const railway = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
  if (railway) return `https://${railway}`;
  return "http://localhost:3000";
}

export function authSecret(): string {
  const s = process.env.AUTH_SECRET ?? "";
  if (s.length < 16) throw new Error("AUTH_SECRET is not set (16+ characters).");
  return s;
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

// Railway's edge sets X-Real-IP; the first X-Forwarded-For entry is client-supplied, so the last one is used as fallback.
export async function clientIp(): Promise<string> {
  const h = await headers();
  const real = h.get("x-real-ip")?.trim();
  if (real) return real;
  const fwd = h.get("x-forwarded-for");
  if (fwd) {
    const parts = fwd.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return "unknown";
}
