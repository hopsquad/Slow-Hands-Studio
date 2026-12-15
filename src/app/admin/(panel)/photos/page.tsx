import { savePhoto } from "../../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { GalleryUpload } from "@/components/admin/PhotoPicker";
import { Empty, Tick, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function PhotosAdmin({ searchParams }: { searchParams: FlashParams }) {
  await requireAdmin();
  const flash = await searchParams;
  const rows = await db.media.findMany({ orderBy: [{ inGallery: "desc" }, { sort: "asc" }, { createdAt: "desc" }], take: 200, select: { id: true, alt: true, inGallery: true, sort: true } });
  return (
    <>
      <Flash {...flash} />
      <Title note="Everything you've uploaded. The gallery shows up on the site once three photos are in it." action={<GalleryUpload />}>
        Photos
      </Title>
      {rows.length ? (
        <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {rows.map((m) => (
            <li key={m.id} className="sh-card !p-4">
              <img src={`/api/img/${m.id}?s=small`} alt={m.alt} loading="lazy" className="w-full aspect-[4/3] object-cover rounded-2xl bg-sand" />
              <form action={savePhoto} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={m.id} />
                <label className="block">
                  <span className="sh-label">What's in the photo?</span>
                  <input name="alt" defaultValue={m.alt} maxLength={200} className="sh-input" placeholder="Friends holding painted fans" />
                </label>
                <div className="flex items-center justify-between gap-3">
                  <Tick label="In the gallery" name="inGallery" defaultChecked={m.inGallery} />
                  <label className="flex items-center gap-2">
                    Order
                    <input name="sort" type="number" min={0} max={999} defaultValue={m.sort} className="sh-input !w-20 !min-h-11" />
                  </label>
                </div>
                <div className="flex justify-between gap-3">
                  <button type="submit" className="sh-btn sh-btn-quiet sh-btn-sm">
                    Save
                  </button>
                  <details className="text-right">
                    <summary className="cursor-pointer font-semibold py-2">Delete</summary>
                    <button type="submit" name="delete" value="1" className="underline font-semibold text-clay cursor-pointer">
                      Yes, delete for good
                    </button>
                  </details>
                </div>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No photos yet">Add a bunch at once. People laughing, hands at work, finished pieces.</Empty>
      )}
    </>
  );
}
