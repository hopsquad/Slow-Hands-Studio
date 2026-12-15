import Link from "next/link";
import { Art, Sparkle } from "@/components/Art";
import { Band, Founder, GalleryGrid, Heading, MadeSoFar, Ruffle } from "@/components/site/Blocks";
import { ProductCard, WorkshopCard } from "@/components/site/Cards";
import { NewsletterForm } from "@/components/site/forms";
import { PhotoImg } from "@/components/site/Picture";
import { galleryReady } from "@/components/site/Shell";
import { publishedProducts, testimonials, upcomingWorkshops } from "@/lib/server/catalog";
import { galleryPhotos, photosById, type Photo } from "@/lib/server/media";
import { getBusiness, getFeatures, getWords } from "@/lib/server/settings";

export default async function Home() {
  const [biz, features, words] = await Promise.all([getBusiness(), getFeatures(), getWords()]);
  const showGallery = await galleryReady(features);
  const [workshops, goods, quotes, photos, gallery] = await Promise.all([
    features.workshops ? upcomingWorkshops(3) : [],
    features.goods ? publishedProducts({ featured: true, take: 4 }) : [],
    features.testimonials ? testimonials() : [],
    photosById([words.heroPhotoId, words.founderPhotoId]).catch(() => new Map<string, Photo>()),
    showGallery ? galleryPhotos(9) : [],
  ]);
  const hero = photos.get(words.heroPhotoId);

  return (
    <>
      <section className="sh-wrap pt-6 md:pt-10 pb-16 md:pb-24 grid lg:grid-cols-[1.08fr_1fr] gap-10 lg:gap-6 items-center">
        <div>
          <h1 className="sh-display sh-h1 max-sm:!text-[11.2vw] lg:!text-[clamp(3.6rem,6.2vw,5.3rem)]">
            {words.heroHeadline.split(/(?<=[.!?])\s+/).map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>
          <p className="sh-lead mt-7">{words.heroText}</p>
          <div className="mt-9 flex flex-wrap gap-3 max-sm:flex-col">
            {features.workshops ? (
              <Link href="/workshops" className="sh-btn sh-btn-main">
                Explore workshops
              </Link>
            ) : null}
            {features.goods ? (
              <Link href="/goods" className="sh-btn sh-btn-line">
                Discover handmade goods
              </Link>
            ) : null}
          </div>
        </div>
        <div className="relative w-full max-w-[560px] mx-auto aspect-square">
          <Art name="sun" className="absolute -top-[2%] -right-[4%] w-[56%]" />
          <div className="absolute left-0 top-[12%] w-[47%] aspect-[4/5] rounded-t-full rounded-b-[30px] sh-terracotta grid place-items-center overflow-hidden -rotate-3">
            <Art name="shell" className="w-[86%]" />
          </div>
          <div className="absolute right-[2%] bottom-[1%] w-[43%] aspect-square rounded-[34px_26px_38px_24px] sh-lavender grid place-items-center overflow-hidden rotate-4">
            <Art name="cake" className="w-[84%]" />
          </div>
          {hero ? (
            <Ruffle className="absolute left-[17%] bottom-[5%] w-[60%]">
              <PhotoImg photo={hero} sizes="(min-width: 1024px) 340px, 60vw" eager className="w-full h-full object-cover" />
            </Ruffle>
          ) : (
            <div className="absolute left-[17%] bottom-[3%] w-[54%] drop-shadow-[0_6px_0_rgb(57_46_40_/_0.12)]">
              <Art name="heart" className="sh-sway w-full" />
            </div>
          )}
          <Sparkle className="absolute left-[50%] top-[6%] w-7 text-clay" />
          <Sparkle className="absolute left-[2%] bottom-[10%] w-9 text-marigold" />
        </div>
      </section>

      {features.workshops ? (
        <section className="relative bg-sand sh-hem-top" style={{ "--hem": "var(--color-sand)" } as React.CSSProperties}>
          <div className="sh-wrap sh-section">
            <Heading title={words.workshopsTitle} text={words.workshopsText}>
              {workshops.length ? (
                <Link href="/workshops" className="sh-link shrink-0">
                  See every workshop
                </Link>
              ) : null}
            </Heading>
            {workshops.length ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {workshops.map((w) => (
                  <div key={w.id} className="sh-rise">
                    <WorkshopCard w={w} waitlist={features.waitlist} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="sh-card text-lg">The next workshop is being dreamed up. {features.newsletter ? "Join the good things list below and you'll hear first." : "Check back soon."}</p>
            )}
          </div>
        </section>
      ) : null}

      <Band text={words.bandLine} />

      {goods.length ? (
        <section className="sh-wrap sh-section">
          <Heading title={words.goodsTitle} text={words.goodsText}>
            <Link href="/goods" className="sh-link shrink-0">
              See everything
            </Link>
          </Heading>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
            {goods.map((p, i) => (
              <div key={p.id} className={`sh-rise ${i % 2 ? "lg:mt-12" : ""}`}>
                <ProductCard p={p} tall />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="relative bg-clay text-canvas sh-hem sh-hem-top my-5" style={{ "--hem": "var(--color-clay)" } as React.CSSProperties}>
        <div className="sh-wrap sh-section">
          <Founder title={words.founderTitle} story={words.founderStory} photo={photos.get(words.founderPhotoId)}>
            {biz.founderName ? <p className="sh-hand text-4xl mt-2">{biz.founderName}</p> : null}
            <Link href="/about" className="sh-btn sh-btn-line mt-7 hover:!bg-canvas hover:!border-canvas hover:!text-ink">
              Read the story
            </Link>
          </Founder>
        </div>
      </section>

      {showGallery ? (
        <section className="sh-wrap sh-section">
          <Heading title={words.galleryTitle}>
            <Link href="/gallery" className="sh-link shrink-0">
              See more photos
            </Link>
          </Heading>
          <GalleryGrid photos={gallery} />
        </section>
      ) : (
        <section className="sh-wrap sh-section">
          <Heading title="What our hands have been up to">
            {biz.instagramUrl ? (
              <a href={biz.instagramUrl} target="_blank" rel="noreferrer" className="sh-link shrink-0">
                See it all on Instagram
              </a>
            ) : null}
          </Heading>
          <MadeSoFar />
        </section>
      )}

      {quotes.length ? (
        <section className="sh-wrap pb-24">
          <Heading title="Kind words" />
          <div className="grid md:grid-cols-3 gap-6">
            {quotes.map((q) => (
              <figure key={q.id} className="sh-card sh-rise">
                <blockquote className="sh-display text-[1.35rem] leading-snug">{q.quote}</blockquote>
                <figcaption className="mt-5 font-semibold">
                  {q.name}
                  {q.context ? <span className="sh-hint block font-normal">{q.context}</span> : null}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {features.privateEvents ? (
        <section className="sh-wrap pb-20 md:pb-28">
          <div className="sh-pink rounded-[44px_36px_48px_32px] overflow-hidden grid md:grid-cols-[1.1fr_1fr] items-center">
            <div className="p-8 md:p-14">
              <h2 className="sh-display sh-h2">{words.privateTitle}</h2>
              <p className="mt-5 text-[1.12rem] max-w-[44ch]">{words.privateText}</p>
              <Link href="/private-events" className="sh-btn sh-btn-dark mt-8">
                Let's make something together
              </Link>
            </div>
            <Art name="fan" className="w-[78%] mx-auto -mb-6 md:mb-0" />
          </div>
        </section>
      ) : null}

      {features.newsletter ? (
        <section id="good-things" className="relative sh-marigold sh-hem-top -mb-10 pb-10" style={{ "--hem": "var(--color-marigold)" } as React.CSSProperties}>
          <div className="sh-wrap sh-section grid md:grid-cols-[1.2fr_1fr] gap-10 items-center">
            <div>
              <h2 className="sh-display sh-h2 max-w-[12ch]">{words.newsletterTitle}</h2>
              <p className="mt-5 mb-8 text-[1.12rem] max-w-[44ch]">{words.newsletterText}</p>
              <NewsletterForm />
            </div>
            <Art name="flower" className="w-60 md:w-[78%] mx-auto" />
          </div>
        </section>
      ) : null}
    </>
  );
}
