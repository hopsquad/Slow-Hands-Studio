"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Tab = { href: string; label: string; icon?: string };
const GROUPS: Tab[][] = [
  [
    { href: "/admin", label: "Home", icon: "M4 11.5L12 4.5L20 11.5M6.5 10V19.5H17.5V10" },
    { href: "/admin/workshops", label: "Workshops", icon: "M4.5 6.5H19.5V19.5H4.5ZM4.5 11H19.5M8.5 4V8M15.5 4V8" },
    { href: "/admin/bookings", label: "Bookings", icon: "M9 11.5A3.4 3.4 0 1 0 9 4.7A3.4 3.4 0 0 0 9 11.5M3 19.5Q3.5 14.5 9 14.5T15 19.5M15.5 5.2Q18.5 5.7 18.4 8.4T15.8 11.4M17.5 14.8Q20.7 15.8 21 19.5" },
    { href: "/admin/goods", label: "Goods" },
    { href: "/admin/orders", label: "Orders" },
    { href: "/admin/inquiries", label: "Inbox", icon: "M4 6H20V18.5H4ZM4.5 6.5L12 13L19.5 6.5" },
  ],
  [
    { href: "/admin/photos", label: "Photos" },
    { href: "/admin/words", label: "Words" },
    { href: "/admin/people", label: "People" },
    { href: "/admin/messages", label: "Emails" },
    { href: "/admin/connections", label: "Connections" },
    { href: "/admin/settings", label: "Settings" },
  ],
];
const ALL = GROUPS.flat();
const BAR = ALL.filter((t) => t.icon);
const REST = ALL.filter((t) => !t.icon);

function Count({ n, className = "" }: { n?: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={`bg-clay text-canvas text-[0.8rem] leading-none rounded-full min-w-6 h-6 px-1.5 grid place-items-center ${className}`}>
      {n}
      <span className="sr-only"> new</span>
    </span>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const TAB = "relative w-full min-h-16 flex flex-col items-center justify-center gap-0.5 text-[0.8rem] font-semibold cursor-pointer";
const PILL = "px-3.5 py-0.5 rounded-2xl";

export function AdminNav({ badges }: { badges: Record<string, number> }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [path]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const isHere = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const inRest = REST.some((t) => isHere(t.href));

  return (
    <>
      <nav aria-label="Admin" className="hidden lg:flex flex-col gap-6">
        {GROUPS.map((g, i) => (
          <ul key={i} className="flex flex-col gap-1">
            {g.map((t) => (
              <li key={t.href}>
                <Link href={t.href} aria-current={isHere(t.href) ? "page" : undefined} className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl font-semibold whitespace-nowrap hover:bg-sand aria-[current=page]:bg-marigold">
                  {t.label}
                  <Count n={badges[t.href]} />
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </nav>

      {/* Phones get a tab bar within thumb reach. Everything else sits behind More. */}
      {more ? <button type="button" aria-label="Close" onClick={() => setMore(false)} className="lg:hidden fixed inset-0 z-40 bg-ink/45" /> : null}
      <nav aria-label="Admin" className="lg:hidden fixed inset-x-0 bottom-0 z-50 bg-paper border-t border-line pb-[env(safe-area-inset-bottom)]">
        {more ? (
          <ul id="admin-more" className="grid grid-cols-2 gap-2.5 px-5 pt-5 pb-4 border-b border-line">
            {REST.map((t) => (
              <li key={t.href}>
                <Link href={t.href} aria-current={isHere(t.href) ? "page" : undefined} className="flex items-center justify-between gap-2 min-h-13 px-4 rounded-2xl bg-sand font-semibold aria-[current=page]:bg-marigold">
                  {t.label}
                  <Count n={badges[t.href]} />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <ul className="grid grid-cols-5 px-1">
          {BAR.map((t) => (
            <li key={t.href}>
              <Link href={t.href} aria-current={isHere(t.href) ? "page" : undefined} className={TAB}>
                <span className={`${PILL} ${isHere(t.href) && !more ? "bg-marigold" : ""}`}>
                  <Icon d={t.icon!} />
                </span>
                {t.label}
                <Count n={badges[t.href]} className="absolute top-1 left-1/2 ml-1.5" />
              </Link>
            </li>
          ))}
          <li>
            <button type="button" className={TAB} aria-expanded={more} aria-controls="admin-more" onClick={() => setMore((v) => !v)}>
              <span className={`${PILL} ${more || inRest ? "bg-marigold" : ""}`}>
                <Icon d={more ? "M6 6L18 18M18 6L6 18" : "M4 9Q8 6.5 12 9T20 9M4 15.5Q8 13 12 15.5T20 15.5"} />
              </span>
              More
              {more ? null : <Count n={REST.reduce((s, t) => s + (badges[t.href] ?? 0), 0)} className="absolute top-1 left-1/2 ml-1.5" />}
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
