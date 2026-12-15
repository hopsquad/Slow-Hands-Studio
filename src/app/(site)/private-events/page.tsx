import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/site/Blocks";
import { InquiryForm } from "@/components/site/forms";
import { getFeatures, getWords } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Private events" };

export default async function PrivateEventsPage() {
  const [features, words] = await Promise.all([getFeatures(), getWords()]);
  if (!features.privateEvents) notFound();
  return (
    <>
      <PageTitle title={words.privateTitle} text={words.privateText} art="cake" color="lavender" />
      <section className="sh-wrap pb-24 grid lg:grid-cols-[1fr_1.3fr] gap-12 items-start">
        <div className="sh-marigold rounded-[40px_32px_44px_30px] p-8 md:p-10">
          <h2 className="sh-display sh-h3">How it goes</h2>
          <ol className="mt-5 space-y-5 list-decimal pl-5 marker:font-semibold">
            <li>Tell us a little about your group and the day.</li>
            <li>We write back with ideas and a price.</li>
            <li>Once you say yes, we bring the materials and set the table.</li>
          </ol>
          <p className="mt-6">Sending this form doesn't commit you to anything.</p>
        </div>
        <div className="sh-card !p-6 md:!p-10">
          <InquiryForm kind="private_event" button="Send it over" />
        </div>
      </section>
    </>
  );
}
