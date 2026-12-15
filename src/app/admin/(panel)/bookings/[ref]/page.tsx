import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelBooking, markBookingPaid, saveBookingNotes } from "../../../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { Area, PaidForm, Panel, Status, Tick, Title } from "@/components/admin/ui";
import { fullDate, stamp, timeRange } from "@/lib/dates";
import { money } from "@/lib/format";
import { BOOKING_LABEL } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { bookingPath } from "@/lib/server/messaging";
import { getBusiness } from "@/lib/server/settings";

export default async function BookingAdmin({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: FlashParams }) {
  await requireAdmin();
  const [{ ref }, flash, biz] = await Promise.all([params, searchParams, getBusiness()]);
  const b = await db.booking.findUnique({ where: { ref }, include: { customer: true, workshop: true } });
  if (!b) notFound();
  const w = b.workshop;
  const live = b.status === "confirmed" || b.status === "pending";
  return (
    <>
      <Flash {...flash} />
      <Title action={<Status value={b.status} label={BOOKING_LABEL[b.status]} />}>{b.customer.name}</Title>
      <div className="grid xl:grid-cols-2 gap-6 items-start">
        <Panel title={w.title}>
          <p>
            {fullDate(w.startsAt, w.timezone)}, {timeRange(w.startsAt, w.endsAt, w.timezone)}
          </p>
          <p className="mt-1">
            {b.seats === 1 ? "1 seat" : `${b.seats} seats`}, {b.amountCents ? money(b.amountCents, b.currency) : "free"}
          </p>
          {b.notes ? <p className="mt-4 p-4 bg-sand rounded-2xl">{b.notes}</p> : null}
          <p className="mt-4">
            <a href={`mailto:${b.customer.email}`} className="sh-link break-all">
              {b.customer.email}
            </a>
            <br />
            {b.customer.phone}
          </p>
          <p className="sh-hint mt-4">
            Booked {stamp(b.createdAt, biz.timezone)}. Reference {b.ref}.
          </p>
          <p className="mt-4 flex flex-wrap gap-5">
            <Link href={`/admin/workshops/${w.id}`} className="sh-link">
              Everyone in this workshop
            </Link>
            <a href={bookingPath(b)} className="sh-link">
              The guest's page
            </a>
          </p>
        </Panel>
        <div className="space-y-6">
          {b.amountCents ? (
            <Panel title="Payment">
              {b.paidAt ? (
                <>
                  <p>
                    {money(b.paidCents, b.currency)} paid by {b.paidMethod}, {stamp(b.paidAt, biz.timezone)}.
                  </p>
                  {b.refundedAt ? (
                    <p className="mt-2 font-semibold">
                      {money(b.refundedCents, b.currency)} refunded {stamp(b.refundedAt, biz.timezone)}.
                    </p>
                  ) : b.paidMethod !== "online" ? (
                    <form action={markBookingPaid} className="mt-3">
                      <input type="hidden" name="ref" value={b.ref} />
                      <button type="submit" name="undo" value="1" className="underline font-semibold cursor-pointer">
                        Undo
                      </button>
                    </form>
                  ) : null}
                </>
              ) : b.status === "confirmed" ? (
                <PaidForm action={markBookingPaid} refCode={b.ref} amount={b.amountCents} />
              ) : (
                <p className="text-soft">{b.status === "pending" ? "They're on the payment page right now." : "Never paid."}</p>
              )}
            </Panel>
          ) : null}
          <Panel title="Your notes">
            <form action={saveBookingNotes} className="space-y-3">
              <input type="hidden" name="ref" value={b.ref} />
              <Area label="Only you see these" name="adminNotes" defaultValue={b.adminNotes} rows={3} />
              <button type="submit" className="sh-btn sh-btn-quiet sh-btn-sm">
                Save notes
              </button>
            </form>
          </Panel>
          {live ? (
            <Panel title="Cancel this booking" note="The seats open up again right away.">
              <form action={cancelBooking} className="space-y-3">
                <input type="hidden" name="ref" value={b.ref} />
                {b.paidMethod === "online" && !b.refundedAt ? <Tick label={`Refund ${money(b.paidCents, b.currency)} to their card`} name="refund" defaultChecked /> : null}
                <Tick label="Email them about it" name="tell" defaultChecked />
                <button type="submit" className="sh-btn sh-btn-line sh-btn-sm">
                  Cancel booking
                </button>
              </form>
            </Panel>
          ) : null}
        </div>
      </div>
    </>
  );
}
