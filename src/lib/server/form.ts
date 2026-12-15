import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { clip } from "../format";

// Small helpers shared by every admin action. Results come back to the page as ?ok= or ?err=.
export function str(fd: FormData, key: string, max = 4000): string {
  const v = fd.get(key);
  return typeof v === "string" ? clip(v.replace(/\r\n/g, "\n"), max) : "";
}
export const on = (fd: FormData, key: string) => Boolean(fd.get(key));
export function int(fd: FormData, key: string, min: number, max: number, fallback: number): number {
  const n = Number.parseInt(str(fd, key, 12), 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}
export const ids = (fd: FormData, key: string) => str(fd, key, 2000).split(",").filter((x) => /^[a-z0-9]{10,40}$/.test(x)).slice(0, 12);

const withParam = (path: string, key: string, message: string) => `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(message)}`;
export function done(path: string, message: string): never {
  revalidatePath("/", "layout");
  redirect(withParam(path, "ok", message));
}
export function fail(path: string, message: string): never {
  redirect(withParam(path, "err", message));
}

// Accepts full web links and paths on this site; anything else becomes blank.
export function safeLink(input: string, allowPath = false): string {
  if (allowPath && /^\/(?![/\\])/.test(input)) return input;
  try {
    const u = new URL(input);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
}
