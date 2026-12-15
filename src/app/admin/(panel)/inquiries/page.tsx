import Link from "next/link";
import { Flash } from "@/components/admin/Flash";
import { Empty, Filters, Status, Title } from "@/components/admin/ui";
import { readYmd, stamp } from "@/lib/dates";
import { INQUIRY_KIND_LABEL, INQUIRY_LABEL } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getBusiness } from "@/lib/server/settings";

export default async function Inbox({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; show?: string }> }) {
  await requireAdmin();
  const { ok, err, show = "open" } = await searchParams;
  const biz = await getBusiness();
  const rows = await db.inquiry.findMany({ where: show === "closed" ? { status: "closed" } : show === "events" ? { kind: "private_event" } : { status: { not: "closed" } }, orderBy: { createdAt: "desc" }, take: 200, include: { customer: true } });
  return (
    <>
      <Flash ok={ok} err={err} />
      <Title note="Private events, custom pieces and hellos from the site.">Inbox</Title>
      <Filters
        base="/admin/inquiries"
        current={show}
        options={[
          { id: "open", label: "Open" },
          { id: "events", label: "Private events" },
          { id: "closed", label: "Closed" },
        ]}
      />
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((q) => (
            <li key={q.id}>
              <Link href={`/admin/inquiries/${q.id}`} className="sh-card !py-4 flex flex-wrap justify-between gap-3 hover:border-clay">
                <span className="min-w-0 max-w-[60ch]">
                  <span className="font-semibold text-lg">{q.customer.name}</span>
                  <span className="sh-hint block">
                    {INQUIRY_KIND_LABEL[q.kind]}
                    {q.topic ? `, ${q.topic}` : ""}
                    {q.eventDate ? `, ${readYmd(q.eventDate)}` : ""}
                  </span>
                  <span className="block mt-1 line-clamp-2">{q.message}</span>
                </span>
                <span className="text-right">
                  <Status value={q.status} label={INQUIRY_LABEL[q.status]} />
                  <span className="sh-hint block mt-1">{stamp(q.createdAt, biz.timezone)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="All quiet">Notes from the site show up here.</Empty>
      )}
    </>
  );
}
