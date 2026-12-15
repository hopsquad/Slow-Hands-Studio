import type { Metadata, Viewport } from "next";
import { Caveat, DM_Sans, Fraunces } from "next/font/google";
import { appUrl } from "@/lib/server/env";
import { getBusiness, getWords } from "@/lib/server/settings";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["SOFT", "WONK", "opsz"], variable: "--font-fraunces", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap" });

// Content comes from the database, so nothing is baked in at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [biz, words] = await Promise.all([getBusiness(), getWords()]);
  return {
    metadataBase: new URL(appUrl()),
    title: { default: `${biz.name} | Handmade things and creative gatherings`, template: `%s | ${biz.name}` },
    description: words.heroText,
    robots: biz.searchable ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { title: biz.name, description: words.heroText, type: "website", siteName: biz.name, images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: biz.tagline }] },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#FAF5EA", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${dmSans.variable} ${caveat.variable}`}>
      <body>{children}</body>
    </html>
  );
}
