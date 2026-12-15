export type CurrencyCode = "USD" | "MXN";

export function money(cents: number | null | undefined, currency: CurrencyCode = "USD"): string {
  if (cents == null) return "";
  const amount = (cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 });
  return currency === "MXN" ? `$${amount} MXN` : `$${amount}`;
}

// "65", "$65.50", "1,250" -> cents; null when it is not a sane amount.
export function parseMoney(input: string, maxCents = 10_000_000): number | null {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const cents = Math.round(parseFloat(cleaned) * 100);
  return cents <= maxCents ? cents : null;
}

export function clip(s: string, max: number): string {
  return s.trim().slice(0, max);
}

export function lines(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "there";
}

export function isEmail(s: string): boolean {
  return s.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

// References avoid look-alike characters so they survive being read out loud.
const REF_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function makeRef(random: (n: number) => number): string {
  let out = "";
  for (let i = 0; i < 6; i++) out += REF_ALPHABET[random(REF_ALPHABET.length)];
  return `SH-${out}`;
}
