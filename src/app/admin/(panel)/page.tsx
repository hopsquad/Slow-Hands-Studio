import Link from "next/link";
import { clearExamples } from "../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { Empty, Panel, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth";
import { seatsLeft } from "@/lib/server/bookings";
import { db } from "@/lib/server/db";
import { getBusiness, getConnections, getWords } from "@/lib/server/settings";
import { longDate, stamp, timeRange } from "@/lib/dates";
import { money } from "@/lib/format";

export default async function AdminHome({ searchParams }: { searchParams: FlashParams }) {
  await requireAdmin();
  const flash = await searchParams;
  const [biz, keys, words, workshops, inbox, orders, samples, recent, photos] = await Promise.all([
    getBusiness(),
    getConnections(),
    getWords(),
    db.workshop.findMany({ where: { status: "published", endsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" }, take: 5 }),
    db.inquiry.count({ where: { status: "new" } }),
    db.order.count({ where: { status: { in: ["requested", "paid"] } } }),
    Promise.all([db.workshop.count({ where: { sample: true } }), db.product.count({ where: { sample: true } })]).then(([a, b]) => a + b),
    db.booking.findMany({ where: { status: "confirmed" }, orderBy: { createdAt: "desc" }, take: 6, include: { customer: true, workshop: true } }),
    db.media.count({ where: { inGallery: true } }),
  ]);
  const left = await seatsLeft(workshops);
  const setup = [
    !biz.logoId && { href: "/admin/settings", text: "Add your logo" },
    !words.heroPhotoId && { href: "/admin/words", text: "Add a photo to the top of the home page" },
    !words.founderPhotoId && { href: "/admin/words", text: "Add a photo of you, and make the story your own" },
    photos < 3 && { href: "/admin/photos", text: "Add a few photos to the gallery" },
    !biz.alertEmail && { href: "/admin/settings", text: "Tell us where to email you about new bookings" },
    !keys.resendKey && { href: "/admin/connections", text: "Connect email so guests get confirmations" },
    !keys.stripeSecretKey && { href: "/admin/connections", text: "Connect Stripe to take card payments" },
    !biz.searchable && { href: "/admin/settings", text: "When everything looks right, let Google find the site" },
  ].filter((x): x is { href: string; text: string } => Boolean(x));

  return (
    <>
      <Flash {...flash} />
      <Title
        action={
          <Link href="/admin/workshops/new" className="sh-btn sh-btn-main">
            New workshop
          </Link>
        }
      >
        Hello{biz.founderName ? `, ${biz.founderName.split(" ")[0]}` : ""}
      </Title>

      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        <Link href="/admin/inquiries" className="sh-pink rounded-3xl p-6 flex items-baseline gap-4">
          <span className="sh-display text-5xl">{inbox}</span>
          <span className="font-semibold">{inbox === 1 ? "new message" : "new messages"}</span>
        </Link>
        <Link href="/admin/orders" className="sh-marigold rounded-3xl p-6 flex items-baseline gap-4">
          <span className="sh-display text-5xl">{orders}</span>
          <span className="font-semibold">{orders === 1 ? "order to look after" : "orders to look after"}</span>
        </Link>
      </div>

      {samples ? (
        <div className="sh-lavender rounded-3xl p-6 mb-8 flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-[56ch]">
            <strong>The site has {samples} examples on it.</strong> Use them to see how things work, or edit one to make it yours. This button removes them, along with any try-out bookings and orders.
          </p>
          <form action={clearExamples}>
            <button type="submit" className="sh-btn sh-btn-dark sh-btn-sm">
              Remove the examples
            </button>
          </form>
        </div>
      ) : null}

      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-6 items-start">
        <Panel title="Coming up">
          {workshops.length ? (
            <ul className="divide-y divide-line">
              {workshops.map((w) => {
                const taken = w.capacity - (left.get(w.id) ?? 0);
                return (
                  <li key={w.id}>
                    <Link href={`/admin/workshops/${w.id}`} className="block py-4 group">
                      <span className="flex justify-between gap-3 font-semibold">
                        <span className="group-hover:underline">{w.title}</span>
                        <span>
                          {taken} of {w.capacity} seats
                        </span>
                      </span>
                      <span className="sh-hint block mb-2">
                        {longDate(w.startsAt, w.timezone)}, {timeRange(w.startsAt, w.endsAt, w.timezone)}
                      </span>
                      <span className="block h-2.5 rounded-full bg-sand overflow-hidden">
                        <span className="block h-full rounded-full bg-olive" style={{ width: `${Math.min(100, (taken / w.capacity) * 100)}%` }} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title="Nothing on the calendar yet">Add a workshop and it shows up here.</Empty>
          )}
        </Panel>
        <div className="space-y-6">
          {setup.length ? (
            <Panel title="Finish setting up">
              <ul className="space-y-2.5">
                {setup.map((s) => (
                  <li key={s.text}>
                    <Link href={s.href} className="sh-link">
                      {s.text}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
          <Panel title="Latest bookings">
            {recent.length ? (
              <ul className="space-y-3">
                {recent.map((b) => (
                  <li key={b.id}>
                    <Link href={`/admin/bookings/${b.ref}`} className="font-semibold hover:underline">
                      {b.customer.name}
                    </Link>
                    <span className="sh-hint block">
                      {b.workshop.title}, {b.seats === 1 ? "1 seat" : `${b.seats} seats`}
                      {b.amountCents ? `, ${money(b.amountCents, b.currency)}` : ""}. {stamp(b.createdAt, biz.timezone)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-soft">They'll land here as they come in.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
