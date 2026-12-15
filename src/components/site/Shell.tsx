import Link from "next/link";
import { galleryPhotos, photosById } from "@/lib/server/media";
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

// A logo uploaded in Settings wins over the built-in one.
export async function Logo({ biz, big = false }: { biz: Business; big?: boolean }) {
  const size = `${big ? "h-32" : "h-14 md:h-[4.5rem]"} w-auto`;
  const photo = biz.logoId ? (await photosById([biz.logoId]).catch(() => new Map())).get(biz.logoId) : undefined;
  if (photo) return <PhotoImg photo={{ ...photo, alt: biz.name }} sizes="220px" eager className={size} />;
  return <img src="/brand/logo.png" alt={biz.name} width={418} height={216} className={size} />;
}

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const [biz, features, news] = await Promise.all([getBusiness(), getFeatures(), getAnnouncement()]);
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
          <div className="grid lg:grid-cols-[1.3fr_1fr] gap-10 lg:gap-14">
            <div className="max-lg:text-center">
              {biz.logoId ? null : <img src="/brand/logo-badge.png" alt="" width={467} height={467} loading="lazy" className="w-32 md:w-36 h-auto mb-8 max-lg:mx-auto" />}
              <p className="sh-display text-[clamp(2rem,4.6vw,3.2rem)] max-w-[14ch] max-lg:max-w-none">Good things grow slowly.</p>
              <Squiggle className="w-44 mt-5 text-marigold max-lg:mx-auto" />
              {features.newsletter ? (
                <div className="sh-foot-news mt-9 max-lg:max-w-md max-lg:mx-auto">
                  <p className="mb-3 font-semibold">Hear about new workshops and fresh pieces.</p>
                  <NewsletterForm dark />
                </div>
              ) : null}
            </div>
            <div className="grid lg:grid-cols-2 gap-8 lg:gap-10 max-lg:w-full max-lg:max-w-md max-lg:mx-auto">
              <nav aria-label="Footer">
                <ul className="max-lg:grid max-lg:grid-cols-2 max-lg:gap-2.5 lg:space-y-1">
                  {nav.map((n) => (
                    <li key={n.href} className="max-lg:last:odd:col-span-2">
                      <Link href={n.href} className="inline-block py-2 hover:underline underline-offset-4 decoration-marigold decoration-2 max-lg:grid max-lg:place-items-center max-lg:h-full max-lg:min-h-13 max-lg:px-3 max-lg:leading-tight max-lg:rounded-[20px_16px_22px_15px] max-lg:border-[1.5px] max-lg:border-canvas/35 max-lg:font-semibold max-lg:text-center">
                        {n.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              <ul className="space-y-1 max-lg:text-center">
                {biz.location ? <li className="py-2">{biz.location}</li> : null}
                {biz.email ? (
                  <li>
                    <a href={`mailto:${biz.email}`} className="inline-block py-2 underline underline-offset-4 break-all">
                      {biz.email}
                    </a>
                  </li>
                ) : null}
                {biz.phone ? (
                  <li>
                    <a href={`tel:${biz.phone.replace(/[^\d+]/g, "")}`} className="inline-block py-2 underline underline-offset-4">
                      {biz.phone}
                    </a>
                  </li>
                ) : null}
                {biz.instagramUrl ? (
                  <li>
                    <a href={biz.instagramUrl} target="_blank" rel="noreferrer" className="inline-block py-2 underline underline-offset-4">
                      Instagram
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          </div>
          <div className="mt-10 lg:mt-16 pt-6 border-t border-canvas/20 flex flex-wrap items-center max-lg:justify-center gap-x-7 gap-y-1 text-[0.92rem] text-canvas/85">
            <span className="max-sm:basis-full max-sm:text-center">
              © {new Date().getFullYear()} {biz.name}
            </span>
            <Link href="/policies" className="hover:underline py-2.5">
              Policies
            </Link>
            <Link href="/privacy" className="hover:underline py-2.5">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
