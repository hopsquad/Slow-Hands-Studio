import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Flash } from "@/components/admin/Flash";
import { Empty, Filters, Status, Title } from "@/components/admin/ui";
import { longDate, stamp } from "@/lib/dates";
import { money } from "@/lib/format";
import { BOOKING_LABEL } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getBusiness } from "@/lib/server/settings";

const SHOW: Record<string, { label: string; where: Prisma.BookingWhereInput }> = {
  coming: { label: "Coming up", where: { status: { in: ["confirmed", "pending"] } } },
  unpaid: { label: "To collect", where: { status: "confirmed", paidAt: null, amountCents: { gt: 0 } } },
  cancelled: { label: "Cancelled", where: { status: "cancelled" } },
  all: { label: "Everything", where: {} },
};

export default async function BookingsAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; show?: string }> }) {
  await requireAdmin();
  const { ok, err, show = "coming" } = await searchParams;
  const biz = await getBusiness();
  const pick = SHOW[show] ?? SHOW.coming;
  const where = show === "coming" ? { ...pick.where, workshop: { endsAt: { gt: new Date() } } } : pick.where;
  const rows = await db.booking.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { customer: true, workshop: true } });
  return (
    <>
      <Flash ok={ok} err={err} />
      <Title>Bookings</Title>
      <Filters base="/admin/bookings" current={show} options={Object.entries(SHOW).map(([id, s]) => ({ id, label: s.label }))} />
      {rows.length ? (
        <div className="sh-card overflow-x-auto !p-3">
          <table className="sh-table sh-table-guests">
            <thead>
              <tr>
                <th>Guest</th>
                <th>Workshop</th>
                <th>Seats</th>
                <th>Money</th>
                <th>Booked</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td>
                    <Link href={`/admin/bookings/${b.ref}`} className="sh-link">
                      {b.customer.name}
                    </Link>
                  </td>
                  <td>
                    {b.workshop.title}
                    <span className="sh-hint block">{longDate(b.workshop.startsAt, b.workshop.timezone)}</span>
                  </td>
                  <td data-label="Seats">{b.seats}</td>
                  <td>
                    {b.amountCents ? money(b.amountCents, b.currency) : "Free"}
                    {b.amountCents ? <span className="sh-hint block">{b.refundedAt ? "Refunded" : b.paidAt ? "Paid" : "Not paid"}</span> : null}
                  </td>
                  <td data-label="Booked">{stamp(b.createdAt, biz.timezone)}</td>
                  <td>
                    <Status value={b.status} label={BOOKING_LABEL[b.status]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="Nothing here yet" />
      )}
    </>
  );
}
