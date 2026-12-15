import Link from "next/link";
import { saveTemplate } from "../../actions";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { Area, Input, Panel, Status, Title } from "@/components/admin/ui";
import { stamp } from "@/lib/dates";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getTemplate } from "@/lib/server/messaging";
import { getBusiness, getConnections } from "@/lib/server/settings";
import { TEMPLATE_KEYS, TEMPLATE_VARS, TEMPLATES } from "@/lib/templates";

export default async function EmailsAdmin({ searchParams }: { searchParams: FlashParams }) {
  await requireAdmin();
  const [flash, biz, keys, templates, recent] = await Promise.all([
    searchParams,
    getBusiness(),
    getConnections(),
    Promise.all(TEMPLATE_KEYS.map(async (key) => ({ key, tpl: await getTemplate(key) }))),
    db.message.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
  ]);
  return (
    <>
      <Flash {...flash} />
      <Title note="The emails your site sends for you. Change the wording so it sounds like you.">Emails</Title>
      {keys.resendKey && keys.emailFrom ? null : (
        <p className="sh-marigold rounded-3xl p-5 mb-6">
          Email isn't connected yet, so these are saved below instead of sent.{" "}
          <Link href="/admin/connections" className="underline font-semibold">
            Connect it
          </Link>
        </p>
      )}
      <p className="sh-hint mb-4">Words in curly braces fill themselves in: {TEMPLATE_VARS.map((v) => `{${v}}`).join(" ")}</p>
      <div className="space-y-3">
        {templates.map(({ key, tpl }) => (
          <details key={key} className="sh-card !py-4">
            <summary className="cursor-pointer">
              <span className="font-semibold">{tpl.label}</span>
              <span className="sh-hint block sm:inline sm:ml-3">{tpl.when}</span>
            </summary>
            <form action={saveTemplate} className="mt-5 space-y-4">
              <input type="hidden" name="key" value={key} />
              <Input label="Subject" name="subject" defaultValue={tpl.subject} maxLength={200} />
              <Area label="Email" name="body" defaultValue={tpl.body} rows={12} />
              <div className="flex flex-wrap items-center gap-5">
                <button type="submit" className="sh-btn sh-btn-main sh-btn-sm">
                  Save wording
                </button>
                {tpl.body !== TEMPLATES[key].body || tpl.subject !== TEMPLATES[key].subject ? (
                  <button type="submit" name="reset" value="1" className="underline font-semibold cursor-pointer">
                    Bring back the original
                  </button>
                ) : null}
              </div>
            </form>
          </details>
        ))}
      </div>
      <Panel title="Sent lately" className="mt-10">
        {recent.length ? (
          <ul className="divide-y divide-line">
            {recent.map((m) => (
              <li key={m.id} className="py-3">
                <details>
                  <summary className="cursor-pointer flex flex-wrap justify-between gap-2">
                    <span className="min-w-0">
                      <span className="font-semibold">{m.subject}</span>
                      <span className="sh-hint block break-all">
                        {m.to}, {stamp(m.createdAt, biz.timezone)}
                      </span>
                    </span>
                    <Status value={m.status} label={m.status === "sent" ? "Sent" : m.status === "failed" ? "Didn't send" : "Saved, not sent"} />
                  </summary>
                  {m.error ? <p className="text-clay font-semibold mt-3">{m.error}</p> : null}
                  <p className="whitespace-pre-wrap break-words bg-sand rounded-2xl p-4 mt-3">{m.body}</p>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-soft">Nothing yet.</p>
        )}
      </Panel>
    </>
  );
}
