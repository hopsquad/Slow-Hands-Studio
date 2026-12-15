import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd, Paragraphs } from "@/components/site/Blocks";
import { seatsLine } from "@/components/site/Cards";
import { BookingForm, WaitlistForm } from "@/components/site/forms";
import { PhotoImg, Picture } from "@/components/site/Picture";
import { StickyBook } from "@/components/site/StickyBook";
import { fullDate, timeRange } from "@/lib/dates";
import { lines, money } from "@/lib/format";
import { MAX_SEATS } from "@/lib/inventory";
import { workshopBySlug } from "@/lib/server/catalog";
import { appUrl } from "@/lib/server/env";
import { getBusiness, getConnections, getFeatures } from "@/lib/server/settings";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const w = await workshopBySlug((await params).slug);
  if (!w) return { title: "Workshop" };
  return { title: w.title, description: w.summary, openGraph: { title: w.title, description: w.summary, ...(w.photos[0] ? { images: [`/api/img/${w.photos[0].id}?s=large`] } : {}) } };
}

export default async function WorkshopPage({ params }: Props) {
  const [features, w] = await Promise.all([getFeatures(), workshopBySlug((await params).slug)]);
  if (!w || !features.workshops) notFound();
  const [biz, keys] = await Promise.all([getBusiness(), getConnections()]);
  const open = w.state === "open" || w.state === "few";
  const included = lines(w.included);
  const fact = "grid grid-cols-[5.5rem_1fr] gap-3 py-3 border-b border-line";

  return (
    <div className="sh-wrap pt-4 md:pt-8 pb-24">
      {w.sample ? null : (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Event",
            name: w.title,
            description: w.summary,
            startDate: w.startsAt.toISOString(),
            endDate: w.endsAt.toISOString(),
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            eventStatus: "https://schema.org/EventScheduled",
            location: { "@type": "Place", name: w.venue, address: w.venue },
            organizer: { "@type": "Organization", name: biz.name, url: appUrl() },
            ...(w.photos[0] ? { image: `${appUrl()}/api/img/${w.photos[0].id}?s=large` } : {}),
            offers: { "@type": "Offer", price: w.priceCents / 100, priceCurrency: w.currency, url: `${appUrl()}/workshops/${w.slug}`, availability: w.left ? "https://schema.org/InStock" : "https://schema.org/SoldOut" },
          }}
        />
      )}
      <div className="grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-16 items-start">
        <div className="sh-lift">
          <div className="aspect-[4/3] overflow-hidden rounded-[40px_32px_44px_30px]">
            <Picture photo={w.photos[0]} art={w.art} color={w.color} sizes="(min-width: 1024px) 640px, 100vw" eager />
          </div>
          <h1 className="sh-display text-[clamp(2.5rem,6vw,4.4rem)] mt-8">{w.title}</h1>
          <p className="sh-lead mt-4">{w.summary}</p>
          <dl className="mt-8 border-t border-line">
            <div className={fact}>
              <dt className="font-semibold">When</dt>
              <dd>
                {fullDate(w.startsAt, w.timezone)}
                <br />
                {timeRange(w.startsAt, w.endsAt, w.timezone)}
              </dd>
            </div>
            <div className={fact}>
              <dt className="font-semibold">Where</dt>
              <dd>
                {w.venue || "To be announced"}
                {w.address ? <span className="sh-hint block">You'll get the exact address with your booking.</span> : null}
              </dd>
            </div>
            <div className={fact}>
              <dt className="font-semibold">Price</dt>
              <dd>
                {w.priceCents ? `${money(w.priceCents, w.currency)} per person` : "Free"}
                {w.priceNote ? <span className="sh-hint block">{w.priceNote}</span> : null}
              </dd>
            </div>
          </dl>
          <Paragraphs text={w.description} className="mt-9 text-[1.08rem] max-w-[62ch]" />
          {included.length ? (
            <>
              <h2 className="sh-display sh-h3 mt-9 mb-3">What's on the table</h2>
              <ul className="list-disc pl-5 space-y-1.5 marker:text-terracotta">
                {included.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </>
          ) : null}
          {w.requirements ? (
            <>
              <h2 className="sh-display sh-h3 mt-9 mb-3">Good to know</h2>
              <Paragraphs text={w.requirements} />
            </>
          ) : null}
          <h2 className="sh-display sh-h3 mt-9 mb-3">If plans change</h2>
          <Paragraphs text={w.cancellationPolicy || biz.cancellationPolicy} />
          {w.photos.length > 1 ? (
            <div className="grid grid-cols-2 gap-3 mt-10">
              {w.photos.slice(1).map((p) => (
                <PhotoImg key={p.id} photo={p} sizes="(min-width: 1024px) 320px, 50vw" className="w-full aspect-square object-cover rounded-3xl" />
              ))}
            </div>
          ) : null}
        </div>

        <aside id="book" className="sh-card !p-6 md:!p-9 lg:sticky lg:top-28 scroll-mt-28">
          <div className="flex items-center justify-between gap-3 mb-6">
            <h2 className="sh-display sh-h3">{open ? "Save your spot" : seatsLine(w)}</h2>
            {open ? <span className="sh-status sh-status-wait">{seatsLine(w)}</span> : null}
          </div>
          {w.sample ? <p className="sh-flash mb-6">Booking isn't open for this one yet. You can try the form, but no seat is saved and nothing is charged.</p> : null}
          {open ? (
            <BookingForm slug={w.slug} requestKey={randomUUID()} priceCents={w.priceCents} currency={w.currency} maxSeats={Math.min(MAX_SEATS, w.left)} online={Boolean(keys.stripeSecretKey) && !w.sample} paymentNote={biz.paymentNote} />
          ) : w.state === "full" && features.waitlist ? (
            <>
              <p className="mb-6 text-soft">Every seat is taken. Leave your name and we'll write if one opens up.</p>
              <WaitlistForm slug={w.slug} />
            </>
          ) : (
            <p>
              There's more coming.{" "}
              <Link href="/workshops" className="sh-link">
                See what's next
              </Link>
            </p>
          )}
        </aside>
      </div>
      {open ? <StickyBook label={`Save a seat${w.priceCents ? `, ${money(w.priceCents, w.currency)}` : ""}`} /> : null}
    </div>
  );
}
