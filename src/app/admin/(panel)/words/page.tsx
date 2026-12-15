import { saveTestimonial, saveWords } from "../../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { Area, Input, Panel, Tick, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getAnnouncement, getWords } from "@/lib/server/settings";

export default async function WordsAdmin({ searchParams }: { searchParams: FlashParams }) {
  await requireAdmin();
  const [flash, w, news, quotes] = await Promise.all([searchParams, getWords(), getAnnouncement(), db.testimonial.findMany({ orderBy: { createdAt: "desc" } })]);
  return (
    <>
      <Flash {...flash} />
      <Title note="The words and main photos on the site. Clear a box to bring back the original wording.">Words</Title>
      <form action={saveWords} className="space-y-6 max-w-3xl">
        <Panel title="Announcement" note="A strip across the top of every page.">
          <div className="space-y-4">
            <Tick label="Show it" name="newsOn" defaultChecked={news.on} />
            <Input label="What's the news?" name="newsText" defaultValue={news.text} maxLength={160} placeholder="Two seats left for shell art this Friday." />
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Link words" name="newsLabel" defaultValue={news.linkLabel} maxLength={40} placeholder="Grab one" />
              <Input label="Link goes to" name="newsLink" defaultValue={news.link} maxLength={300} placeholder="/workshops" />
            </div>
          </div>
        </Panel>
        <Panel title="Top of the home page">
          <div className="space-y-4">
            <Input label="Headline" name="heroHeadline" defaultValue={w.heroHeadline} maxLength={120} />
            <Area label="Underneath" name="heroText" defaultValue={w.heroText} rows={3} />
            <PhotoPicker name="heroPhotoId" initial={[w.heroPhotoId]} max={1} label="Photo" hint="It gets a pleated edge, so a photo with the subject in the middle works best" />
          </div>
        </Panel>
        <Panel title="Your story">
          <div className="space-y-4">
            <Input label="Heading" name="founderTitle" defaultValue={w.founderTitle} maxLength={120} />
            <Area label="In your own words" name="founderStory" defaultValue={w.founderStory} rows={9} hint="Leave an empty line between paragraphs" />
            <PhotoPicker name="founderPhotoId" initial={[w.founderPhotoId]} max={1} label="A photo of you" />
          </div>
        </Panel>
        <Panel title="Section headings">
          <div className="space-y-4">
            <Input label="Workshops" name="workshopsTitle" defaultValue={w.workshopsTitle} maxLength={120} />
            <Area label="Workshops, underneath" name="workshopsText" defaultValue={w.workshopsText} rows={2} />
            <Input label="The big handwritten line" name="bandLine" defaultValue={w.bandLine} maxLength={80} />
            <Input label="Handmade goods" name="goodsTitle" defaultValue={w.goodsTitle} maxLength={120} />
            <Area label="Handmade goods, underneath" name="goodsText" defaultValue={w.goodsText} rows={2} />
            <Input label="Private events" name="privateTitle" defaultValue={w.privateTitle} maxLength={120} />
            <Area label="Private events, underneath" name="privateText" defaultValue={w.privateText} rows={3} />
            <Input label="Gallery" name="galleryTitle" defaultValue={w.galleryTitle} maxLength={120} />
            <Input label="Newsletter" name="newsletterTitle" defaultValue={w.newsletterTitle} maxLength={120} />
            <Area label="Newsletter, underneath" name="newsletterText" defaultValue={w.newsletterText} rows={2} />
          </div>
        </Panel>
        <button type="submit" className="sh-btn sh-btn-main">
          Save the words
        </button>
      </form>

      <div className="max-w-3xl mt-12">
        <h2 className="sh-display text-3xl mb-2">Kind words</h2>
        <p className="text-soft mb-5">Real things real guests have said. Ask before you share someone's name.</p>
        <div className="space-y-4">
          {[...quotes, null].map((q) => (
            <form key={q?.id ?? "new"} action={saveTestimonial} className="sh-card space-y-4">
              <input type="hidden" name="id" value={q?.id ?? ""} />
              <Area label={q ? "What they said" : "Add one"} name="quote" defaultValue={q?.quote} rows={2} maxLength={500} required />
              <div className="grid sm:grid-cols-2 gap-4">
                <Input label="Name" name="name" defaultValue={q?.name} maxLength={80} required />
                <Input label="From" name="context" defaultValue={q?.context} maxLength={80} placeholder="Cake decorating, April" />
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <Tick label="Show on the site" name="visible" defaultChecked={q?.visible ?? true} />
                <button type="submit" className="sh-btn sh-btn-quiet sh-btn-sm">
                  Save
                </button>
                {q ? (
                  <button type="submit" name="delete" value="1" formNoValidate className="underline font-semibold cursor-pointer">
                    Remove
                  </button>
                ) : null}
              </div>
            </form>
          ))}
        </div>
      </div>
    </>
  );
}
