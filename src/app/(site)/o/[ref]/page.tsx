import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Art } from "@/components/Art";
import { firstName, money } from "@/lib/format";
import { asArt } from "@/lib/options";
import { safeEqual } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { syncOrder } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false }, referrer: "no-referrer" };

type Props = { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ ref }, { t = "" }] = await Promise.all([params, searchParams]);
  const load = () => db.order.findUnique({ where: { ref }, include: { items: { include: { product: true } }, customer: true } });
  const first = await load();
  if (!first || !safeEqual(String(t), first.token)) notFound();
  const payUrl = await syncOrder(first);
  const o = first.status === "pending" ? ((await load()) ?? first) : first;
  const name = firstName(o.customer.name);
  const title = {
    pending: "Almost there",
    requested: `Thank you, ${name}`,
    paid: `It's yours, ${name}`,
    fulfilled: `Enjoy it, ${name}`,
    cancelled: "This order is cancelled",
    expired: "This order wasn't finished",
  }[o.status];
  const product = o.items[0]?.product;

  return (
    <section className="sh-wrap pt-8 md:pt-14 pb-24 grid lg:grid-cols-[1fr_1.1fr] gap-12 items-center">
      <div className={`sh-${product?.color ?? "marigold"} rounded-[40px_32px_44px_30px] aspect-square max-lg:max-w-sm grid place-items-center`}>
        <Art name={asArt(product?.art ?? "flower")} className="sh-sway w-[78%]" />
      </div>
      <div>
        <h1 className="sh-display text-[clamp(2.6rem,6vw,4.6rem)]">{title}</h1>
        {o.status === "requested" ? <p className="sh-lead mt-5">Your note is in. We'll write back soon to sort out payment and how it gets to you.</p> : null}
        <div className="sh-card mt-8 !p-6 md:!p-8">
          {o.items.map((i) => (
            <p key={i.id} className="flex justify-between gap-4">
              <span className="font-semibold">
                {i.name}
                {i.qty > 1 ? `, ${i.qty}` : ""}
              </span>
              <span>{money(i.unitCents * i.qty, o.currency)}</span>
            </p>
          ))}
          <p className="flex justify-between gap-4 mt-2">
            <span>{o.fulfilment === "ship" ? "Shipping" : "Pickup"}</span>
            <span>{o.shippingCents ? money(o.shippingCents, o.currency) : "Free"}</span>
          </p>
          <p className="flex justify-between gap-4 mt-4 pt-4 border-t border-line sh-display text-2xl">
            <span>Total</span>
            <span>{money(o.totalCents, o.currency)}</span>
          </p>
          <p className="sh-hint mt-3">
            {o.refundedAt ? `Refunded ${money(o.refundedCents, o.currency)}. ` : o.paidAt ? "Paid, thank you. " : ""}Reference {o.ref}
          </p>
        </div>
        {o.sample ? <p className="sh-flash mt-5">This piece isn't for sale yet, so this was a try-out and nothing is on its way.</p> : null}
        <div className="mt-7 flex flex-wrap gap-3">
          {o.status === "pending" && payUrl ? (
            <a href={payUrl} className="sh-btn sh-btn-main">
              Finish paying
            </a>
          ) : null}
          <Link href="/goods" className="sh-btn sh-btn-line">
            See more handmade goods
          </Link>
        </div>
      </div>
    </section>
  );
}
