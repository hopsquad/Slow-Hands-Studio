import Link from "next/link";
import type { ProductView, WorkshopView } from "@/lib/server/catalog";
import { dayNum, monthShort, timeRange, weekday } from "@/lib/dates";
import { money } from "@/lib/format";
import { KIND_LABEL } from "@/lib/options";
import { Picture } from "./Picture";

export function seatsLine(w: Pick<WorkshopView, "state" | "left">): string {
  if (w.state === "full") return "Full";
  if (w.state === "closed") return "Booking closed";
  if (w.state === "past") return "Wrapped up";
  return w.left === 1 ? "1 seat left" : `${w.left} seats left`;
}

export function WorkshopCard({ w, waitlist }: { w: WorkshopView; waitlist: boolean }) {
  const open = w.state === "open" || w.state === "few";
  return (
    <article className="sh-lift relative flex flex-col h-full bg-paper rounded-[30px_26px_32px_24px] overflow-hidden border border-line">
      <div className="relative aspect-[5/4]">
        <Picture photo={w.photos[0]} art={w.art} color={w.color} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" />
        <div className="absolute top-4 left-4 bg-canvas rounded-[20px_16px_22px_15px] px-4 pt-2 pb-2.5 text-center leading-none">
          <span className="block text-[0.82rem] font-semibold">{weekday(w.startsAt, w.timezone)}</span>
          <span className="sh-display block text-[2.5rem] my-0.5">{dayNum(w.startsAt, w.timezone)}</span>
          <span className="block text-[0.82rem] font-semibold">{monthShort(w.startsAt, w.timezone)}</span>
        </div>
        {w.sample ? <span className="sh-tag absolute top-4 right-4">Example</span> : null}
      </div>
      <div className="flex flex-col flex-1 p-6">
        <h3 className="sh-display sh-h3">
          <Link href={`/workshops/${w.slug}`} className="after:absolute after:inset-0">
            {w.title}
          </Link>
        </h3>
        <p className="text-soft mt-2">{w.summary}</p>
        <p className="mt-4 text-[0.95rem]">
          {timeRange(w.startsAt, w.endsAt, w.timezone)}
          <br />
          {w.venue}
        </p>
        <div className="mt-auto pt-5 flex items-end justify-between gap-3">
          <div>
            <span className="sh-display text-2xl">{w.priceCents ? money(w.priceCents, w.currency) : "Free"}</span>
            <span className={`block text-[0.92rem] font-semibold ${w.state === "few" ? "text-clay" : "text-soft"}`}>{seatsLine(w)}</span>
          </div>
          <span className="sh-btn sh-btn-sm sh-btn-main">{open ? "Save a seat" : w.state === "full" && waitlist ? "Join the waitlist" : "See details"}</span>
        </div>
      </div>
    </article>
  );
}

export function priceLine(p: Pick<ProductView, "priceCents" | "currency" | "variants" | "kind">): string {
  if (p.kind === "commission" || (p.priceCents == null && !p.variants.some((v) => v.priceCents != null))) return "Price on request";
  const prices = p.variants.length ? p.variants.map((v) => v.priceCents ?? p.priceCents ?? 0) : [p.priceCents ?? 0];
  const low = Math.min(...prices);
  return `${Math.max(...prices) > low ? "From " : ""}${money(low, p.currency)}`;
}

export function ProductCard({ p, tall = false }: { p: ProductView; tall?: boolean }) {
  const gone = p.left === 0;
  return (
    <article className="sh-lift relative">
      <div className={`relative overflow-hidden rounded-[34px_28px_36px_26px] ${tall ? "aspect-[4/5]" : "aspect-square"}`}>
        <Picture photo={p.photos[0]} art={p.art} color={p.color} sizes="(min-width: 1024px) 290px, 50vw" className={gone ? "opacity-60" : ""} />
        <span className="sh-tag absolute bottom-3 left-3">{gone ? "Found a home" : KIND_LABEL[p.kind]}</span>
        {p.sample ? <span className="sh-tag absolute top-3 right-3">Example</span> : null}
      </div>
      <h3 className="sh-display text-[1.25rem] leading-tight mt-4">
        <Link href={`/goods/${p.slug}`} className="after:absolute after:inset-0">
          {p.title}
        </Link>
      </h3>
      <p className="text-soft mt-1">{priceLine(p)}</p>
    </article>
  );
}
