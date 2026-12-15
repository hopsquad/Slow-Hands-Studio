"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type NavItem = { href: string; label: string };

export function Header({ nav, logo, name }: { nav: NavItem[]; logo: React.ReactNode; name: string }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-canvas">
        <div className="sh-wrap flex items-center justify-between h-18 md:h-22">
          <Link href="/" aria-label={`${name}, home`} className="shrink-0">
            {logo}
          </Link>
          <nav aria-label="Main" className="hidden lg:flex items-center gap-8">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} aria-current={path.startsWith(n.href) ? "page" : undefined} className="font-semibold py-2 border-b-[3px] border-transparent hover:border-marigold aria-[current=page]:border-terracotta transition-colors">
                {n.label}
              </Link>
            ))}
          </nav>
          <button type="button" className="lg:hidden w-12 h-12 -mr-2 grid place-items-center" aria-expanded={open} aria-controls="sh-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)}>
            <svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M7 8C14 14 19 19 25 25M25 7C19 14 13 19 7 25" /> : <path d="M4 10Q10 7 16 10T28 10M4 21Q10 18 16 21T28 21" />}
            </svg>
          </button>
        </div>
      </header>
      {open ? (
        <nav id="sh-menu" aria-label="Menu" className="lg:hidden fixed inset-x-0 top-18 md:top-22 bottom-0 z-40 bg-canvas overflow-y-auto">
          <ul className="sh-wrap py-6">
            {nav.map((n) => (
              <li key={n.href} className="border-b border-line">
                <Link href={n.href} className="sh-display block text-[2.3rem] py-4">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </>
  );
}
