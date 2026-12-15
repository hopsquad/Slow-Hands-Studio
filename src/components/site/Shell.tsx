import Link from "next/link";
import { galleryPhotos, photosById } from "@/lib/server/media";
import { hasSamples } from "@/lib/server/catalog";
import { getAnnouncement, getBusiness, getFeatures } from "@/lib/server/settings";
import type { Business, Features } from "@/lib/site";
import { Squiggle } from "../Art";
import { Header, type NavItem } from "./Header";
import { NewsletterForm } from "./forms";
import { PhotoImg } from "./Picture";

export const GALLERY_MIN = 3;

// Gallery needs a few photos before it is worth a link.
export async function galleryReady(features: Features): Promise<boolean> {
  if (!features.gallery) return false;
  try {
    return (await galleryPhotos(GALLERY_MIN)).length >= GALLERY_MIN;
  } catch {
    return false;
  }
}

export async function Logo({ biz, big = false }: { biz: Business; big?: boolean }) {
  const photo = biz.logoId ? (await photosById([biz.logoId]).catch(() => new Map())).get(biz.logoId) : undefined;
  if (photo) return <PhotoImg photo={{ ...photo, alt: biz.name }} sizes="220px" eager className={`${big ? "h-28" : "h-13 md:h-16"} w-auto`} />;
  return <span className={`sh-hand block leading-none ${big ? "text-6xl" : "text-[2.1rem] md:text-[2.4rem]"}`}>{biz.name.replace(/ studio$/i, "").toLowerCase()}</span>;
}

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [biz, features, news, samples] = await Promise.all([getBusiness(), getFeatures(), getAnnouncement(), hasSamples()]);
  const nav: NavItem[] = [
    features.workshops && { href: "/workshops", label: "Workshops" },
    features.goods && { href: "/goods", label: "Handmade goods" },
    features.privateEvents && { href: "/private-events", label: "Private events" },
    (await galleryReady(features)) && { href: "/gallery", label: "Gallery" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Say hello" },
  ].filter((n): n is NavItem => Boolean(n));

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-ink focus:text-canvas focus:px-5 focus:py-3 focus:rounded-2xl">
        Skip to content
      </a>
      {samples ? <p className="bg-ink text-canvas text-center text-[0.92rem] py-2 px-5">Preview site. The workshops and goods marked Example aren't real yet.</p> : null}
      {news.on && news.text ? (
        <p className="sh-marigold text-center font-semibold py-2.5 px-5">
          {news.text}{" "}
          {news.link && news.linkLabel ? (
            <a href={news.link} className="underline underline-offset-4 decoration-2">
              {news.linkLabel}
            </a>
          ) : null}
        </p>
      ) : null}
      <Header nav={nav} logo={<Logo biz={biz} />} name={biz.name} />
      <main id="main">{children}</main>
      <footer className="bg-ink text-canvas sh-hem-top relative mt-5" style={{ "--hem": "var(--color-ink)" } as React.CSSProperties}>
        <div className="sh-wrap pt-20 pb-10">
          <div className="grid lg:grid-cols-[1.3fr_1fr] gap-14">
            <div>
              <p className="sh-display text-[clamp(2rem,4.6vw,3.2rem)] max-w-[14ch]">Good things grow slowly.</p>
              <Squiggle className="w-44 mt-5 text-marigold" />
              {features.newsletter ? (
                <div className="sh-foot-news mt-9">
                  <p className="mb-3 font-semibold">Hear about new workshops and fresh pieces.</p>
                  <NewsletterForm dark />
                </div>
              ) : null}
            </div>
            <div className="grid sm:grid-cols-2 gap-10">
              <nav aria-label="Footer">
                <ul className="space-y-1">
                  {nav.map((n) => (
                    <li key={n.href}>
                      <Link href={n.href} className="inline-block py-1.5 hover:underline underline-offset-4 decoration-marigold decoration-2">
                        {n.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <ul className="space-y-1">
                {biz.location ? <li className="py-1.5">{biz.location}</li> : null}
                {biz.email ? (
                  <li>
                    <a href={`mailto:${biz.email}`} className="inline-block py-1.5 underline underline-offset-4 break-all">
                      {biz.email}
                    </a>
                  </li>
                ) : null}
                {biz.phone ? (
                  <li>
                    <a href={`tel:${biz.phone.replace(/[^\d+]/g, "")}`} className="inline-block py-1.5 underline underline-offset-4">
                      {biz.phone}
                    </a>
                  </li>
                ) : null}
                {biz.instagramUrl ? (
                  <li>
                    <a href={biz.instagramUrl} target="_blank" rel="noreferrer" className="inline-block py-1.5 underline underline-offset-4">
                      Instagram
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          </div>
          <div className="mt-16 pt-6 border-t border-canvas/20 flex flex-wrap gap-x-7 gap-y-2 text-[0.92rem] text-canvas/85">
            <span>
              © {new Date().getFullYear()} {biz.name}
            </span>
            <Link href="/policies" className="hover:underline">
              Policies
            </Link>
            <Link href="/privacy" className="hover:underline">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
