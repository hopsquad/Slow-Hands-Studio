import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MadeSoFar, PageTitle } from "@/components/site/Blocks";
import { WorkshopCard } from "@/components/site/Cards";
import { upcomingWorkshops } from "@/lib/server/catalog";
import { getFeatures, getWords } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Workshops" };

export default async function WorkshopsPage() {
  const [features, words] = await Promise.all([getFeatures(), getWords()]);
  if (!features.workshops) notFound();
  const workshops = await upcomingWorkshops();
  return (
    <>
      <PageTitle title={words.workshopsTitle} text={words.workshopsText} art="brush" color="olive" />
      <section className="sh-wrap pb-20">
        {workshops.length ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {workshops.map((w) => (
              <WorkshopCard key={w.id} w={w} waitlist={features.waitlist} />
            ))}
          </div>
        ) : (
          <div className="sh-card max-w-2xl">
            <p className="sh-display sh-h3">The next one is being dreamed up.</p>
            <p className="mt-3 text-soft">New workshops show up here first.</p>
          </div>
        )}
      </section>
      <section className="sh-wrap pb-24">
        <h2 className="sh-display sh-h2 mb-10">Some of what we've made</h2>
        <MadeSoFar />
        {features.privateEvents ? (
          <p className="mt-12 text-lg">
            Want one of these just for your group?{" "}
            <Link href="/private-events" className="sh-link">
              Plan a private gathering
            </Link>
          </p>
        ) : null}
      </section>
    </>
  );
}
