import { notFound } from "next/navigation";
import { saveInquiry } from "../../../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { Area, entries, Panel, Pick, Title } from "@/components/admin/ui";
import { readYmd, stamp } from "@/lib/dates";
import { INQUIRY_KIND_LABEL, INQUIRY_LABEL } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getBusiness } from "@/lib/server/settings";

export default async function InquiryAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: FlashParams }) {
  await requireAdmin();
  const [{ id }, flash, biz] = await Promise.all([params, searchParams, getBusiness()]);
  const q = await db.inquiry.findUnique({ where: { id }, include: { customer: true } });
  if (!q) notFound();
  const facts = [
    ["About", `${INQUIRY_KIND_LABEL[q.kind]}${q.topic ? `, ${q.topic}` : ""}`],
    ["Date", q.eventDate ? readYmd(q.eventDate) : ""],
    ["Guests", q.guests ? String(q.guests) : ""],
    ["Where", q.location],
    ["Phone", q.customer.phone],
    ["Sent", stamp(q.createdAt, biz.timezone)],
  ].filter(([, v]) => v);
  return (
    <>
      <Flash {...flash} />
      <Title
        action={
          <a href={`mailto:${q.customer.email}?subject=${encodeURIComponent(`Your note to ${biz.name}`)}`} className="sh-btn sh-btn-main">
            Reply by email
          </a>
        }
      >
        {q.customer.name}
      </Title>
      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-6 items-start">
        <Panel>
          <p className="whitespace-pre-wrap text-lg">{q.message}</p>
          <dl className="mt-6 border-t border-line">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[5rem_1fr] gap-3 py-2.5 border-b border-line">
                <dt className="font-semibold">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel title="Keeping track">
          <form action={saveInquiry} className="space-y-4">
            <input type="hidden" name="id" value={q.id} />
            <Pick label="Where it stands" name="status" defaultValue={q.status} options={entries(INQUIRY_LABEL)} />
            <Area label="Your notes" name="adminNotes" defaultValue={q.adminNotes} rows={5} hint="Only you see these" />
            <button type="submit" className="sh-btn sh-btn-main w-full">
              Save
            </button>
          </form>
        </Panel>
      </div>
    </>
  );
}
