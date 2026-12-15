import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Flash } from "@/components/admin/Flash";
import { Empty, Filters, Status, Title } from "@/components/admin/ui";
import { stamp } from "@/lib/dates";
import { money } from "@/lib/format";
import { ORDER_LABEL } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getBusiness } from "@/lib/server/settings";

const SHOW: Record<string, { label: string; where: Prisma.OrderWhereInput }> = {
  open: { label: "To look after", where: { status: { in: ["requested", "paid", "pending"] } } },
  done: { label: "Handed over", where: { status: "fulfilled" } },
  cancelled: { label: "Cancelled", where: { status: "cancelled" } },
  all: { label: "Everything", where: {} },
};

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; show?: string }> }) {
  await requireAdmin();
  const { ok, err, show = "open" } = await searchParams;
  const biz = await getBusiness();
  const rows = await db.order.findMany({ where: (SHOW[show] ?? SHOW.open).where, orderBy: { createdAt: "desc" }, take: 200, include: { customer: true, items: true } });
  return (
    <>
      <Flash ok={ok} err={err} />
      <Title>Orders</Title>
      <Filters base="/admin/orders" current={show} options={Object.entries(SHOW).map(([id, s]) => ({ id, label: s.label }))} />
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.ref}`} className="sh-card !py-4 grid sm:grid-cols-[1.5fr_1fr_auto] gap-2 sm:items-center hover:border-clay">
                <span>
                  <span className="font-semibold text-lg">{o.items.map((i) => i.name).join(", ")}</span>
                  <span className="sh-hint block">
                    {o.customer.name}, {stamp(o.createdAt, biz.timezone)}
                  </span>
                </span>
                <span>
                  {money(o.totalCents, o.currency)}
                  <span className="sh-hint block">{o.fulfilment === "ship" ? "Shipping" : "Pickup"}</span>
                </span>
                <Status value={o.status} label={ORDER_LABEL[o.status]} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="Nothing here yet" />
      )}
    </>
  );
}
