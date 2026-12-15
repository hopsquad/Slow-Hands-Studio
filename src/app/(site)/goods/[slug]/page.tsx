import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd, Paragraphs } from "@/components/site/Blocks";
import { priceLine } from "@/components/site/Cards";
import { InquiryForm, OrderForm } from "@/components/site/forms";
import { PhotoImg, Picture } from "@/components/site/Picture";
import { money } from "@/lib/format";
import { KIND_LABEL } from "@/lib/options";
import { productBySlug } from "@/lib/server/catalog";
import { appUrl } from "@/lib/server/env";
import { getConnections, getFeatures } from "@/lib/server/settings";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await productBySlug((await params).slug);
  if (!p) return { title: "Handmade goods" };
  return { title: p.title, description: p.summary, openGraph: { title: p.title, description: p.summary, ...(p.photos[0] ? { images: [`/api/img/${p.photos[0].id}?s=large`] } : {}) } };
}

export default async function ProductPage({ params }: Props) {
  const [features, p] = await Promise.all([getFeatures(), productBySlug((await params).slug)]);
  if (!p || !features.goods) notFound();
  const keys = await getConnections();
  const gone = p.left === 0;
  const ask = priceLine(p) === "Price on request";
  const low = p.variants.length ? Math.min(...p.variants.map((v) => v.priceCents ?? p.priceCents ?? 0)) : (p.priceCents ?? 0);

  return (
    <div className="sh-wrap pt-4 md:pt-8 pb-24">
      {p.sample || ask ? null : (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.title,
            description: p.summary || p.title,
            ...(p.photos.length ? { image: p.photos.map((x) => `${appUrl()}/api/img/${x.id}?s=large`) } : {}),
            offers: { "@type": "Offer", price: low / 100, priceCurrency: p.currency, url: `${appUrl()}/goods/${p.slug}`, availability: gone ? "https://schema.org/SoldOut" : "https://schema.org/InStock" },
          }}
        />
      )}
      <Link href="/goods" className="sh-link">
        All handmade goods
      </Link>
      <div className="grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-16 items-start mt-6">
        <div className="sh-lift grid gap-3">
          <div className="aspect-square overflow-hidden rounded-[40px_32px_44px_30px]">
            <Picture photo={p.photos[0]} art={p.art} color={p.color} sizes="(min-width: 1024px) 640px, 100vw" eager />
          </div>
          {p.photos.length > 1 ? (
            <div className="grid grid-cols-3 gap-3">
              {p.photos.slice(1).map((x) => (
                <PhotoImg key={x.id} photo={x} sizes="220px" className="w-full aspect-square object-cover rounded-3xl" />
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <span className="sh-status">{gone ? "Found a home" : KIND_LABEL[p.kind]}</span>
          <h1 className="sh-display text-[clamp(2.4rem,5.4vw,4rem)] mt-4">{p.title}</h1>
          <p className="sh-display text-3xl mt-4">{priceLine(p)}</p>
          <p className="sh-lead mt-5">{p.summary}</p>
          <Paragraphs text={p.description} className="mt-5" />
          <ul className="mt-4 mb-9 text-soft space-y-1">
            {p.leadTime ? <li>Ready in {p.leadTime}</li> : null}
            {p.pickup ? <li>Pickup available</li> : null}
            {p.ships ? <li>Ships for {p.shippingCents ? money(p.shippingCents, p.currency) : "free"}</li> : null}
          </ul>
          <div className="sh-card !p-6 md:!p-8">
            {p.sample ? <p className="sh-flash mb-6">This piece isn't for sale yet. You can try the form, but nothing is ordered or charged.</p> : null}
            {gone ? (
              <>
                <p className="sh-display sh-h3 mb-2">This one found its person.</p>
                <p className="mb-6 text-soft">Want something like it? Send a note and we'll talk.</p>
              </>
            ) : null}
            {gone || ask ? (
              <InquiryForm kind="commission" topic={p.title} button="Send a note" />
            ) : (
              <OrderForm
                slug={p.slug}
                requestKey={randomUUID()}
                priceCents={p.priceCents ?? low}
                currency={p.currency}
                left={p.left}
                variants={p.variants.map((v) => ({ id: v.id, name: v.name, priceCents: v.priceCents ?? p.priceCents ?? 0, left: p.left == null ? null : (p.leftBy[v.id] ?? 0) }))}
                pickup={p.pickup}
                ships={p.ships}
                shippingCents={p.shippingCents}
                online={Boolean(keys.stripeSecretKey) && !p.sample}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
