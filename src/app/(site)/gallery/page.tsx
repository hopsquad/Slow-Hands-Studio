import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GalleryGrid } from "@/components/site/Blocks";
import { GALLERY_MIN } from "@/components/site/Shell";
import { galleryPhotos } from "@/lib/server/media";
import { getFeatures, getWords } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryPage() {
  const [features, words] = await Promise.all([getFeatures(), getWords()]);
  const photos = features.gallery ? await galleryPhotos() : [];
  if (photos.length < GALLERY_MIN) notFound();
  return (
    <section className="sh-wrap pt-8 md:pt-14 pb-24">
      <h1 className="sh-display sh-h1 mb-12">{words.galleryTitle}</h1>
      <GalleryGrid photos={photos} />
    </section>
  );
}
