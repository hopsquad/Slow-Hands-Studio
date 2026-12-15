import type { Metadata } from "next";
import Link from "next/link";
import { Band, Founder, MadeSoFar } from "@/components/site/Blocks";
import { photosById } from "@/lib/server/media";
import { getBusiness, getFeatures, getWords } from "@/lib/server/settings";

export const metadata: Metadata = { title: "About" };

const BELIEFS = [
  { title: "Come as you are", text: "You don't need to be artistic. You need to be a little curious." },
  { title: "Wobbly is welcome", text: "Handmade means you can see the hand. We like it that way." },
  { title: "Better together", text: "Half of what gets made at the table is the conversation." },
];

export default async function AboutPage() {
  const [biz, words, features] = await Promise.all([getBusiness(), getWords(), getFeatures()]);
  const photo = words.founderPhotoId ? (await photosById([words.founderPhotoId])).get(words.founderPhotoId) : undefined;
  return (
    <>
      <section className="sh-wrap pt-8 pb-20 md:pt-14 md:pb-24">
        <Founder title={words.founderTitle} story={words.founderStory} photo={photo} framed>
          {biz.founderName ? <p className="sh-hand text-4xl text-clay mt-2">{biz.founderName}</p> : null}
        </Founder>
      </section>
      <Band text="Come as you are. Create what you feel." />
      <section className="sh-wrap sh-section">
        <div className="grid md:grid-cols-3 gap-10">
          {BELIEFS.map((b) => (
            <div key={b.title} className="sh-rise">
              <h2 className="sh-display sh-h3">{b.title}</h2>
              <p className="mt-3 text-soft">{b.text}</p>
            </div>
          ))}
        </div>
        <h2 className="sh-display sh-h2 mt-24 mb-10">What our hands have been up to</h2>
        <MadeSoFar />
        <div className="mt-16 flex flex-wrap gap-3 max-sm:flex-col">
          {features.workshops ? (
            <Link href="/workshops" className="sh-btn sh-btn-main">
              Come create with us
            </Link>
          ) : null}
          <Link href="/contact" className="sh-btn sh-btn-line">
            Say hello
          </Link>
        </div>
      </section>
    </>
  );
}
