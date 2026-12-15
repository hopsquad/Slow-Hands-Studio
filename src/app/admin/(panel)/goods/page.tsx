import Link from "next/link";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { Empty, Status, Title } from "@/components/admin/ui";
import { money } from "@/lib/format";
import { tracksStock } from "@/lib/inventory";
import { KIND_LABEL, STATUS_LABEL } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function GoodsAdmin({ searchParams }: { searchParams: FlashParams }) {
  await requireAdmin();
  const flash = await searchParams;
  const rows = await db.product.findMany({ orderBy: [{ status: "asc" }, { sort: "asc" }, { createdAt: "desc" }], take: 300, include: { variants: true } });
  return (
    <>
      <Flash {...flash} />
      <Title
        action={
          <Link href="/admin/goods/new" className="sh-btn sh-btn-main">
            New piece
          </Link>
        }
      >
        Handmade goods
      </Title>
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((p) => {
            const stock = p.variants.length ? p.variants.reduce((n, v) => n + v.stock, 0) : p.stock;
            return (
              <li key={p.id}>
                <Link href={`/admin/goods/${p.id}`} className="sh-card !py-4 grid sm:grid-cols-[1.5fr_1fr_auto] gap-2 sm:items-center hover:border-clay">
                  <span>
                    <span className="font-semibold text-lg">{p.title}</span>
                    <span className="sh-hint block">{KIND_LABEL[p.kind]}</span>
                  </span>
                  <span>
                    {p.priceCents == null ? "Price on request" : money(p.priceCents, p.currency)}
                    <span className="sh-hint block">{tracksStock(p.kind) ? (stock ? `${stock} on the shelf` : "Sold out") : "Made when asked"}</span>
                  </span>
                  <span className="flex gap-2">
                    {p.sample ? <Status value="sample" label="Example" /> : null}
                    <Status value={p.status} label={STATUS_LABEL[p.status]} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty title="The shelves are empty">Add your first piece with New piece.</Empty>
      )}
    </>
  );
}
