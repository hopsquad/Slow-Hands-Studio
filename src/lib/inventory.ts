// Pure rules for seats and stock. The server runs them inside a transaction with the row locked.

export type Claim = { qty: number; firm: boolean; holdExpiresAt: Date | null };

// Firm claims always count; a claim still being paid for counts only while its hold is live.
export function claimed(claims: Claim[], now: Date): number {
  return claims.reduce((n, c) => (c.firm || (c.holdExpiresAt && c.holdExpiresAt > now) ? n + c.qty : n), 0);
}

export function remaining(total: number, claims: Claim[], now: Date): number {
  return Math.max(0, total - claimed(claims, now));
}

export type WorkshopState = "open" | "few" | "full" | "closed" | "past";

export function workshopState(w: { startsAt: Date; endsAt: Date; bookingDeadline: Date | null }, left: number, now: Date): WorkshopState {
  if (w.endsAt <= now) return "past";
  if (w.startsAt <= now || (w.bookingDeadline && w.bookingDeadline <= now)) return "closed";
  if (left <= 0) return "full";
  return left <= 3 ? "few" : "open";
}

// Made-to-order and commission pieces have no shelf to run out of.
export function tracksStock(kind: string): boolean {
  return kind !== "made_to_order" && kind !== "commission";
}

export const MAX_SEATS = 6;
export const MAX_QTY = 5;
