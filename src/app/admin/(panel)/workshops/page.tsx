import Link from "next/link";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { Empty, Status, Title } from "@/components/admin/ui";
import { fullDate } from "@/lib/dates";
import { money } from "@/lib/format";
import { STATUS_LABEL } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { seatsLeft } from "@/lib/server/bookings";
import { db } from "@/lib/server/db";

export default async function WorkshopsAdmin({ searchParams }: { searchParams: FlashParams }) {
  await requireAdmin();
  const flash = await searchParams;
  const all = await db.workshop.findMany({ orderBy: { startsAt: "desc" }, take: 200, include: { _count: { select: { waitlist: true } } } });
  const left = await seatsLeft(all);
  const now = new Date();
  const next = all.filter((w) => w.endsAt > now && w.status !== "archived").reverse();
  const past = all.filter((w) => !next.includes(w));
  const list = (rows: typeof all) => (
    <ul className="space-y-3">
      {rows.map((w) => (
        <li key={w.id}>
          <Link href={`/admin/workshops/${w.id}`} className="sh-card !py-4 grid sm:grid-cols-[1.5fr_1fr_auto] gap-2 sm:items-center hover:border-clay">
            <span>
              <span className="font-semibold text-lg">{w.title}</span>
              <span className="sh-hint block">{fullDate(w.startsAt, w.timezone)}</span>
            </span>
            <span>
              {w.capacity - (left.get(w.id) ?? 0)} of {w.capacity} seats, {w.priceCents ? money(w.priceCents, w.currency) : "free"}
              {w._count.waitlist ? <span className="sh-hint block">{w._count.waitlist} on the waitlist</span> : null}
            </span>
            <span className="flex gap-2">
              {w.sample ? <Status value="sample" label="Example" /> : null}
              <Status value={w.status} label={STATUS_LABEL[w.status]} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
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
        Workshops
      </Title>
      {next.length ? list(next) : <Empty title="Nothing coming up">Start with New workshop. It stays a draft until you say so.</Empty>}
      {past.length ? (
        <details className="mt-10">
          <summary className="cursor-pointer font-semibold mb-4">Past and archived ({past.length})</summary>
          {list(past)}
        </details>
      ) : null}
    </>
  );
}
