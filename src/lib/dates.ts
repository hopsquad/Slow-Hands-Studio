// Workshops are stored in UTC with their own timezone; these convert to and from what people read and type.

function parts(d: Date, tz: string) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(d);
  const get = (type: string) => Number(p.find((x) => x.type === type)?.value ?? 0);
  return { y: get("year"), mo: get("month"), d: get("day"), h: get("hour"), mi: get("minute"), s: get("second") };
}

function offsetMs(d: Date, tz: string): number {
  const p = parts(d, tz);
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(d.getTime() / 1000) * 1000;
}

export function isTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

// "2027-01-15T16:00" typed in a timezone -> the instant. Null when it is not a real date.
export function zonedToUtc(local: string, tz: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const check = new Date(wall);
  if (check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d || h > 23 || mi > 59) return null;
  // Two passes settle the offset on days the clocks change.
  let guess = wall - offsetMs(new Date(wall), tz);
  guess = wall - offsetMs(new Date(guess), tz);
  return new Date(guess);
}

// The instant -> "2027-01-15T16:00" for a datetime-local input.
export function utcToZoned(d: Date, tz: string): string {
  const p = parts(d, tz);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${p.y}-${two(p.mo)}-${two(p.d)}T${two(p.h)}:${two(p.mi)}`;
}

const fmt = (d: Date, tz: string, o: Intl.DateTimeFormatOptions) => d.toLocaleString("en-US", { timeZone: tz, ...o });

export const weekday = (d: Date, tz: string) => fmt(d, tz, { weekday: "short" });
export const monthShort = (d: Date, tz: string) => fmt(d, tz, { month: "short" });
export const dayNum = (d: Date, tz: string) => fmt(d, tz, { day: "numeric" });
export const longDate = (d: Date, tz: string) => fmt(d, tz, { weekday: "long", month: "long", day: "numeric" });
export const fullDate = (d: Date, tz: string) => fmt(d, tz, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
export const stamp = (d: Date, tz: string) => fmt(d, tz, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// "4 to 6 PM", "11 AM to 1:30 PM"
export function timeRange(a: Date, b: Date, tz: string): string {
  const one = (d: Date) => fmt(d, tz, { hour: "numeric", minute: "2-digit" }).replace(":00", "").replace(/\u202f/g, " ");
  const [x, y] = [one(a), one(b)];
  const [xh, xm] = x.split(" ");
  return xm && y.endsWith(xm) ? `${xh} to ${y}` : `${x} to ${y}`;
}

export function isYmd(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function readYmd(s: string): string {
  return isYmd(s) ? new Date(`${s}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : s;
}
