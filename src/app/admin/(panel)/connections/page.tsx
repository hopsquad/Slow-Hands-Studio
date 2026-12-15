import { saveEmail, saveStripe } from "../../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { Input, Panel, Status, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth";
import { appUrl } from "@/lib/server/env";
import { mask } from "@/lib/server/secrets";
import { getBusiness, getConnections } from "@/lib/server/settings";

export default async function ConnectionsAdmin({ searchParams }: { searchParams: FlashParams }) {
  await requireAdmin();
  const [flash, c, biz] = await Promise.all([searchParams, getConnections(), getBusiness()]);
  const email = Boolean(c.resendKey && c.emailFrom);
  const badge = (yes: boolean) => <Status value={yes ? "published" : "draft"} label={yes ? "Connected" : "Not connected"} />;
  return (
    <>
      <Flash {...flash} />
      <Title note="The site works without these. Each one switches something on. Keys are stored encrypted and never shown in full again.">Connections</Title>
      <div className="grid xl:grid-cols-2 gap-6 items-start">
        <Panel title="Card payments" note="Stripe. People pay when they book or buy, and the money goes to your Stripe account.">
          {badge(Boolean(c.stripeSecretKey))}
          <ol className="list-decimal pl-5 my-5 space-y-1.5">
            <li>Make an account at stripe.com.</li>
            <li>In Stripe, open Developers, then API keys, and copy the secret key.</li>
            <li>
              Add a webhook for <span className="break-all font-semibold">{appUrl()}/api/webhooks/stripe</span> with the event checkout.session.completed, and copy its signing secret.
            </li>
          </ol>
          <form action={saveStripe} className="space-y-4">
            <Input label="Secret key" name="stripeSecretKey" type="password" autoComplete="off" placeholder={c.stripeSecretKey ? mask(c.stripeSecretKey) : "sk_live_"} />
            <Input label="Webhook signing secret" name="stripeWebhookSecret" type="password" autoComplete="off" placeholder={c.stripeWebhookSecret ? mask(c.stripeWebhookSecret) : "whsec_"} hint="Confirms a payment even if the guest closes the page early" />
            <div className="flex items-center gap-5">
              <button type="submit" className="sh-btn sh-btn-main sh-btn-sm">
                Save
              </button>
              {c.stripeSecretKey ? (
                <button type="submit" name="disconnect" value="1" className="underline font-semibold cursor-pointer">
                  Disconnect
                </button>
              ) : null}
            </div>
          </form>
        </Panel>
        <Panel title="Email" note="Resend. Sends confirmations to guests and alerts to you.">
          {badge(email)}
          <ol className="list-decimal pl-5 my-5 space-y-1.5">
            <li>Make an account at resend.com.</li>
            <li>Add your website's domain there and follow their steps.</li>
            <li>Make an API key and paste it here.</li>
          </ol>
          <form action={saveEmail} className="space-y-4">
            <Input label="API key" name="resendKey" type="password" autoComplete="off" placeholder={c.resendKey ? mask(c.resendKey) : "re_"} />
            <Input label="From address" name="emailFrom" defaultValue={c.emailFrom} placeholder={`${biz.name} <hello@yourdomain.com>`} />
            <div className="flex flex-wrap items-center gap-5">
              <button type="submit" className="sh-btn sh-btn-main sh-btn-sm">
                Save
              </button>
              {email ? (
                <button type="submit" name="test" value="1" className="sh-btn sh-btn-quiet sh-btn-sm">
                  Send me a test
                </button>
              ) : null}
              {c.resendKey ? (
                <button type="submit" name="disconnect" value="1" className="underline font-semibold cursor-pointer">
                  Disconnect
                </button>
              ) : null}
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}
