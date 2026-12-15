// Result banner for admin forms; actions redirect back with ?ok= or ?err=.
export function Flash({ ok, err }: { ok?: string; err?: string }) {
  if (err) return <p role="alert" className="sh-flash sh-flash-err mb-6">{err}</p>;
  if (ok) return <p role="status" className="sh-flash mb-6">{ok}</p>;
  return null;
}

export type FlashParams = Promise<{ ok?: string; err?: string }>;
