import { notFound } from "next/navigation";
import { markOrderPaid, setOrder } from "../../../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { Area, PaidForm, Panel, Status, Tick, Title } from "@/components/admin/ui";
import { stamp } from "@/lib/dates";
import { money } from "@/lib/format";
import { ORDER_LABEL } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { orderPath } from "@/lib/server/messaging";
import { getBusiness } from "@/lib/server/settings";

export default async function OrderAdmin({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: FlashParams }) {
  await requireAdmin();
  const [{ ref }, flash, biz] = await Promise.all([params, searchParams, getBusiness()]);
  const o = await db.order.findUnique({ where: { ref }, include: { customer: true, items: true } });
  if (!o) notFound();
  return (
    <>
      <Flash {...flash} />
      <Title action={<Status value={o.status} label={ORDER_LABEL[o.status]} />}>{o.customer.name}</Title>
      <div className="grid xl:grid-cols-2 gap-6 items-start">
        <Panel title="What they'd like">
          {o.items.map((i) => (
            <p key={i.id} className="flex justify-between gap-4">
              <span>
                {i.name}
                {i.qty > 1 ? `, ${i.qty}` : ""}
              </span>
              <span>{money(i.unitCents * i.qty, o.currency)}</span>
            </p>
          ))}
          <p className="flex justify-between gap-4 mt-1">
            <span>{o.fulfilment === "ship" ? "Shipping" : "Pickup"}</span>
            <span>{money(o.shippingCents, o.currency)}</span>
          </p>
          <p className="flex justify-between gap-4 mt-3 pt-3 border-t border-line font-semibold">
            <span>Total</span>
            <span>{money(o.totalCents, o.currency)}</span>
          </p>
          {o.shipTo ? <p className="mt-4">Send to: {o.shipTo}</p> : null}
          {o.notes ? <p className="mt-4 p-4 bg-sand rounded-2xl">{o.notes}</p> : null}
          <p className="mt-4">
            <a href={`mailto:${o.customer.email}`} className="sh-link break-all">
              {o.customer.email}
            </a>
            <br />
            {o.customer.phone}
          </p>
          <p className="sh-hint mt-4">
            {stamp(o.createdAt, biz.timezone)}. Reference {o.ref}.{" "}
            <a href={orderPath(o)} className="sh-link">
              Their page
            </a>
          </p>
        </Panel>
        <div className="space-y-6">
          <Panel title="Payment">
            {o.paidAt ? (
              <p>
                {money(o.paidCents, o.currency)} paid by {o.paidMethod}, {stamp(o.paidAt, biz.timezone)}.{o.refundedAt ? ` ${money(o.refundedCents, o.currency)} refunded.` : ""}
              </p>
            ) : o.status === "requested" || o.status === "expired" ? (
              <PaidForm action={markOrderPaid} refCode={o.ref} amount={o.totalCents} tell />
            ) : (
              <p className="text-soft">{o.status === "pending" ? "They're on the payment page right now." : "Never paid."}</p>
            )}
            {o.status === "paid" ? (
              <form action={setOrder} className="mt-5">
                <input type="hidden" name="ref" value={o.ref} />
                <button type="submit" name="to" value="fulfilled" className="sh-btn sh-btn-main sh-btn-sm">
                  {o.fulfilment === "ship" ? "It's in the mail" : "They picked it up"}
                </button>
              </form>
            ) : null}
          </Panel>
          <Panel title="Your notes">
            <form action={setOrder} className="space-y-3">
              <input type="hidden" name="ref" value={o.ref} />
              <Area label="Only you see these" name="adminNotes" defaultValue={o.adminNotes} rows={3} />
              <button type="submit" className="sh-btn sh-btn-quiet sh-btn-sm">
                Save notes
              </button>
            </form>
          </Panel>
          {o.status !== "cancelled" ? (
            <Panel title="Cancel this order">
              <form action={setOrder} className="space-y-3">
                <input type="hidden" name="ref" value={o.ref} />
                {o.paidMethod === "online" && !o.refundedAt ? <Tick label={`Refund ${money(o.paidCents, o.currency)} to their card`} name="refund" defaultChecked /> : null}
                {o.paidAt ? <Tick label="Put it back on the shelf" name="restock" defaultChecked /> : null}
                <button type="submit" name="to" value="cancelled" className="sh-btn sh-btn-line sh-btn-sm">
                  Cancel order
                </button>
              </form>
            </Panel>
          ) : null}
        </div>
      </div>
    </>
  );
}
