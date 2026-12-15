import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Art } from "@/components/Art";
import { fullDate, timeRange } from "@/lib/dates";
import { firstName, lines, money } from "@/lib/format";
import { asArt } from "@/lib/options";
import { safeEqual } from "@/lib/server/auth";
import { syncBooking } from "@/lib/server/bookings";
import { db } from "@/lib/server/db";
import { getBusiness } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Your booking", robots: { index: false, follow: false }, referrer: "no-referrer" };

type Props = { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string }> };

export default async function BookingPage({ params, searchParams }: Props) {
  const [{ ref }, { t = "" }] = await Promise.all([params, searchParams]);
  const load = () => db.booking.findUnique({ where: { ref }, include: { workshop: true, customer: true } });
  const first = await load();
  if (!first || !safeEqual(String(t), first.token)) notFound();
  const payUrl = await syncBooking(first);
  const b = first.status === "pending" ? ((await load()) ?? first) : first;
  const biz = await getBusiness();
  const w = b.workshop;
  const name = firstName(b.customer.name);
  const ok = b.status === "confirmed";

  const title = ok ? `You're in, ${name}` : b.status === "pending" ? "Almost there" : b.status === "cancelled" ? "This booking is cancelled" : "This booking wasn't finished";
  return (
    <section className="sh-wrap pt-8 md:pt-14 pb-24 grid lg:grid-cols-[1fr_1.1fr] gap-12 items-center">
      <div className={`sh-${w.color} rounded-[40px_32px_44px_30px] aspect-square max-lg:max-w-sm grid place-items-center`}>
        <Art name={asArt(w.art)} className="sh-sway w-[78%]" />
      </div>
      <div>
        <h1 className="sh-display text-[clamp(2.6rem,6vw,4.6rem)]">{title}</h1>
        <div className="sh-card mt-8 !p-6 md:!p-8">
          <h2 className="sh-display sh-h3">{w.title}</h2>
          <p className="mt-3">
            {fullDate(w.startsAt, w.timezone)}
            <br />
            {timeRange(w.startsAt, w.endsAt, w.timezone)}
            <br />
            {w.venue}
            {ok && w.address ? (
              <>
                <br />
                {w.address}
              </>
            ) : null}
          </p>
          <p className="mt-4 pt-4 border-t border-line">
            {b.seats === 1 ? "1 seat" : `${b.seats} seats`}
            {b.amountCents ? `, ${money(b.amountCents, b.currency)}` : ""}
            <span className="sh-hint block">
              {b.refundedAt ? `Refunded ${money(b.refundedCents, b.currency)}` : b.paidAt ? "Paid, thank you" : ok && b.amountCents ? biz.paymentNote : ""} Reference {b.ref}
            </span>
          </p>
        </div>
        {w.sample ? <p className="sh-flash mt-5">Booking isn't open for this workshop yet, so this was a try-out and no seat is saved.</p> : null}
        <div className="mt-7 flex flex-wrap gap-3">
          {ok ? (
            <a href={`/api/ics/${b.ref}?t=${b.token}`} className="sh-btn sh-btn-main">
              Add to my calendar
            </a>
          ) : null}
          {b.status === "pending" && payUrl ? (
            <a href={payUrl} className="sh-btn sh-btn-main">
              Finish paying
            </a>
          ) : null}
          {b.status === "expired" || b.status === "cancelled" ? (
            <Link href={`/workshops/${w.slug}`} className="sh-btn sh-btn-main">
              Back to the workshop
            </Link>
          ) : null}
          <Link href="/contact" className="sh-btn sh-btn-line">
            {ok ? "Plans changed? Tell us" : "Say hello"}
          </Link>
        </div>
        {b.status === "pending" ? <p className="sh-hint mt-4">We're holding your seats for about half an hour. Already paid? Refresh this page in a moment.</p> : null}
        {ok && lines(w.included).length ? <p className="mt-8 text-soft">Everything you need will be on the table. Wear something you don't mind getting a little messy.</p> : null}
      </div>
    </section>
  );
}
