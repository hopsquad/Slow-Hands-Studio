import { Empty, Panel, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

const several = (n: number, one: string) => (n ? `${n} ${one}${n === 1 ? "" : "s"}` : "");

export default async function PeopleAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const [people, subscribers] = await Promise.all([
    db.customer.findMany({
      where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {},
      orderBy: { updatedAt: "desc" },
      take: 200,
      include: { _count: { select: { bookings: { where: { status: "confirmed" } }, orders: { where: { status: { in: ["paid", "fulfilled"] } } }, inquiries: true } } },
    }),
    db.subscriber.findMany({ where: { unsubscribedAt: null }, orderBy: { createdAt: "desc" }, take: 500 }),
  ]);
  return (
    <>
      <Title>People</Title>
      <div className="grid xl:grid-cols-[1.6fr_1fr] gap-6 items-start">
        <Panel title="Guests">
          <form className="flex gap-2 mb-4">
            <input name="q" defaultValue={q} aria-label="Search people" placeholder="Name, email or phone" className="sh-input" />
            <button type="submit" className="sh-btn sh-btn-quiet sh-btn-sm !min-h-13">
              Find
            </button>
          </form>
          {people.length ? (
            <ul className="divide-y divide-line">
              {people.map((c) => (
                <li key={c.id} className="py-3">
                  <span className="font-semibold">{c.name}</span>
                  <span className="sh-hint block break-all">{[c.email, c.phone].filter(Boolean).join(", ")}</span>
                  <span className="block text-[0.92rem]">{[several(c._count.bookings, "booking"), several(c._count.orders, "order"), several(c._count.inquiries, "note")].filter(Boolean).join(", ")}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={q ? "No one by that name" : "No one yet"} />
          )}
        </Panel>
        <Panel title={`The good things list (${subscribers.length})`} note="Download it for Mailchimp, Flodesk or whatever you send with. Each person's unsubscribe link is in the file.">
          {subscribers.length ? (
            <>
              <a href="/api/admin/subscribers" className="sh-btn sh-btn-quiet sh-btn-sm">
                Download the list
              </a>
              <ul className="mt-5 space-y-1.5 max-h-96 overflow-y-auto">
                {subscribers.map((s) => (
                  <li key={s.id} className="break-all">
                    {s.email}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-soft">Signups show up here.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
