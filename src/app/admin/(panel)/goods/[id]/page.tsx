import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteProduct, saveProduct } from "../../../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { Area, CURRENCIES, entries, Input, Look, Panel, Pick, Publish, Tick, Title } from "@/components/admin/ui";
import { VariantRows } from "@/components/admin/VariantRows";
import { KIND_LABEL } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

const dollars = (c: number | null | undefined) => (c == null ? "" : String(c / 100));

export default async function ProductAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: FlashParams }) {
  await requireAdmin();
  const [{ id }, flash] = await Promise.all([params, searchParams]);
  const isNew = id === "new";
  const p = isNew ? null : await db.product.findUnique({ where: { id }, include: { variants: { orderBy: { sort: "asc" } } } });
  if (!isNew && !p) notFound();
  return (
    <>
      <Flash {...flash} />
      <Title
        action={
          p?.status === "published" ? (
            <Link href={`/goods/${p.slug}`} className="sh-link">
              See it on the site
            </Link>
          ) : undefined
        }
      >
        {p ? p.title : "New piece"}
      </Title>
      <form action={saveProduct} className="grid xl:grid-cols-[1.7fr_1fr] gap-6 items-start">
        <input type="hidden" name="id" value={p?.id ?? ""} />
        <div className="space-y-6">
          <Panel title="The piece">
            <div className="space-y-4">
              <Input label="Name" name="title" defaultValue={p?.title} required maxLength={80} />
              <Input label="One line about it" name="summary" defaultValue={p?.summary} maxLength={200} />
              <Area label="Tell people more" name="description" defaultValue={p?.description} rows={5} hint="Size, materials, how it was made" />
              <Pick label="What kind of piece is it?" name="kind" defaultValue={p?.kind ?? "one_of_a_kind"} options={entries(KIND_LABEL)} hint="Made to order and custom pieces never sell out. Custom pieces show a message form in place of a price." />
              <Input label="Collection" name="collection" defaultValue={p?.collection} maxLength={80} />
            </div>
          </Panel>
          <Panel title="Photos">
            <div className="space-y-5">
              <PhotoPicker name="photoIds" initial={p?.photoIds ?? []} label="Photos" hint="The first one is the cover" />
              <Look art={p?.art ?? "flower"} color={p?.color ?? "marigold"} />
            </div>
          </Panel>
          <Panel title="Options" note="For sizes or colors. Skip this if there's just one version. A blank price uses the main price.">
            <VariantRows initial={(p?.variants ?? []).map((v) => ({ id: v.id, name: v.name, price: dollars(v.priceCents), stock: v.stock }))} />
          </Panel>
        </div>
        <div className="grid gap-6 max-xl:contents">
          <Panel className="max-xl:order-last">
            <Publish status={p?.status ?? "draft"} sample={p?.sample} />
          </Panel>
          <Panel title="Price and stock">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Price" name="price" inputMode="decimal" defaultValue={dollars(p?.priceCents)} hint="Blank shows Price on request" />
              <Pick label="In" name="currency" defaultValue={p?.currency ?? "USD"} options={CURRENCIES} />
              <Input label="How many you have" name="stock" type="number" min={0} max={9999} defaultValue={p?.stock ?? 1} className="col-span-2" />
              <Input label="Ready in" name="leadTime" defaultValue={p?.leadTime} placeholder="about two weeks" maxLength={80} className="col-span-2" />
            </div>
          </Panel>
          <Panel title="Getting it to them">
            <div className="space-y-4">
              <Tick label="Pickup" name="pickup" defaultChecked={p?.pickup ?? true} />
              <Tick label="Shipping" name="ships" defaultChecked={p?.ships ?? false} />
              <Input label="Shipping cost" name="shipping" inputMode="decimal" defaultValue={dollars(p?.shippingCents ?? 0)} />
            </div>
          </Panel>
          <Panel title="On the site">
            <div className="space-y-4">
              <Tick label="Show on the home page" name="featured" defaultChecked={p?.featured ?? true} />
              <Input label="Order" name="sort" type="number" min={0} max={999} defaultValue={p?.sort ?? 0} hint="Lower numbers come first" />
            </div>
          </Panel>
        </div>
      </form>
      {p ? (
        <form action={deleteProduct} className="mt-8 flex items-center gap-4">
          <input type="hidden" name="id" value={p.id} />
          <Tick label="Yes, delete it" name="sure" />
          <button type="submit" className="sh-btn sh-btn-line sh-btn-sm">
            Delete
          </button>
        </form>
      ) : null}
    </>
  );
}
