import type { Metadata } from "next";
import Link from "next/link";
import { Paragraphs } from "@/components/site/Blocks";
import { getBusiness, getFeatures } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Policies" };

export default async function PoliciesPage() {
  const [biz, features] = await Promise.all([getBusiness(), getFeatures()]);
  return (
    <article className="sh-wrap pt-8 md:pt-14 pb-24">
      <h1 className="sh-display sh-h1 mb-10">Policies</h1>
      <div className="sh-prose max-w-[64ch] text-[1.06rem]">
        {features.workshops ? (
          <>
            <h2>Workshops</h2>
            <Paragraphs text={biz.cancellationPolicy} />
            <p>If a workshop has its own cancellation terms, they're on that workshop's page. If we ever have to cancel, we'll return what you paid.</p>
          </>
        ) : null}
        {features.goods ? (
          <>
            <h2>Handmade goods</h2>
            <p>Every piece is made by hand, so small differences in color, size and texture are part of it. If something arrives damaged, write to us with a photo and we'll make it right.</p>
          </>
        ) : null}
        <h2>Questions</h2>
        <p>
          <Link href="/contact" className="sh-link">
            Send us a note
          </Link>{" "}
          any time.
        </p>
      </div>
    </article>
  );
}
