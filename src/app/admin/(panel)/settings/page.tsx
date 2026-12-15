import { saveSettings } from "../../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { Area, Input, Panel, Pick, Tick, Title } from "@/components/admin/ui";
import { TIMEZONES } from "@/lib/options";
import { requireAdmin } from "@/lib/server/auth";
import { getBusiness, getFeatures } from "@/lib/server/settings";
import { FEATURE_LABEL, type Features } from "@/lib/site";

export default async function SettingsAdmin({ searchParams }: { searchParams: FlashParams }) {
  await requireAdmin();
  const [flash, b, f] = await Promise.all([searchParams, getBusiness(), getFeatures()]);
  return (
    <>
      <Flash {...flash} />
      <Title note="Anything left blank simply doesn't show on the site.">Settings</Title>
      <form action={saveSettings} className="space-y-6 max-w-3xl">
        <Panel title="The studio">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Name" name="name" defaultValue={b.name} maxLength={60} />
            <Input label="Your name" name="founderName" defaultValue={b.founderName} maxLength={60} hint="Signs your story" />
            <Input label="Tagline" name="tagline" defaultValue={b.tagline} maxLength={120} className="sm:col-span-2" />
            <div className="sm:col-span-2">
              <PhotoPicker name="logoId" initial={[b.logoId]} max={1} label="Logo" hint="Your logo is already on the site. Add one here only to replace it" />
            </div>
          </div>
        </Panel>
        <Panel title="How to reach you">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Public email" name="email" type="email" defaultValue={b.email} />
            <Input label="Public phone" name="phone" type="tel" defaultValue={b.phone} maxLength={30} />
            <Input label="Where you are" name="location" defaultValue={b.location} maxLength={120} />
            <Input label="Instagram" name="instagramUrl" type="url" defaultValue={b.instagramUrl} />
            <Input label="Email me about new bookings at" name="alertEmail" type="email" defaultValue={b.alertEmail} hint="Only you see this" />
            <Pick label="Time zone" name="timezone" defaultValue={b.timezone} options={TIMEZONES} />
          </div>
        </Panel>
        <Panel title="What's on the site" note="Switch off anything you don't offer yet. It disappears from the menu too.">
          <div className="grid sm:grid-cols-2 gap-5">
            {(Object.keys(FEATURE_LABEL) as (keyof Features)[]).map((k) => (
              <Tick key={k} name={`f_${k}`} label={FEATURE_LABEL[k].name} hint={FEATURE_LABEL[k].what} defaultChecked={f[k]} />
            ))}
          </div>
        </Panel>
        <Panel title="Small print">
          <div className="space-y-4">
            <Input label="When someone books and card payments are off" name="paymentNote" defaultValue={b.paymentNote} maxLength={300} />
            <Area label="If plans change" name="cancellationPolicy" defaultValue={b.cancellationPolicy} rows={4} hint="Used for every workshop that doesn't have its own" />
          </div>
        </Panel>
        <Panel title="Google">
          <Tick label="Let Google find this site" name="searchable" defaultChecked={b.searchable} hint="Leave it off until the examples are gone and everything looks right" />
        </Panel>
        <button type="submit" className="sh-btn sh-btn-main">
          Save settings
        </button>
      </form>
    </>
  );
}
