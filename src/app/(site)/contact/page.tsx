import type { Metadata } from "next";
import { PageTitle } from "@/components/site/Blocks";
import { InquiryForm } from "@/components/site/forms";
import { getBusiness } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Say hello" };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ about?: string }> }) {
  const custom = (await searchParams).about === "commission";
  const biz = await getBusiness();
  return (
    <>
      <PageTitle
        title={custom ? "Let's make something" : "Say hello"}
        text={custom ? "Tell us what you're picturing: the colors, the size, the feeling. Rough ideas are welcome." : "Questions, ideas, a photo of the thing you made at our table. We'd love to hear from you."}
        art={custom ? "rug" : "sun"}
        color={custom ? "terracotta" : "pink"}
      />
      <section className="sh-wrap pb-24 grid lg:grid-cols-[1.4fr_1fr] gap-12 items-start">
        <div className="sh-card !p-6 md:!p-10">
          <InquiryForm kind={custom ? "commission" : "contact"} button="Send it over" />
        </div>
        <ul className="space-y-4 text-lg">
          {biz.instagramUrl ? (
            <li>
              <a href={biz.instagramUrl} target="_blank" rel="noreferrer" className="sh-link">
                Message us on Instagram
              </a>
            </li>
          ) : null}
          {biz.email ? (
            <li>
              <a href={`mailto:${biz.email}`} className="sh-link break-all">
                {biz.email}
              </a>
            </li>
          ) : null}
          {biz.phone ? (
            <li>
              <a href={`tel:${biz.phone.replace(/[^\d+]/g, "")}`} className="sh-link">
                {biz.phone}
              </a>
            </li>
          ) : null}
          {biz.location ? <li className="text-soft">{biz.location}</li> : null}
        </ul>
      </section>
    </>
  );
}
