"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const GROUPS = [
  [
    { href: "/admin", label: "Home" },
    { href: "/admin/workshops", label: "Workshops" },
    { href: "/admin/bookings", label: "Bookings" },
    { href: "/admin/goods", label: "Goods" },
    { href: "/admin/orders", label: "Orders" },
    { href: "/admin/inquiries", label: "Inbox" },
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

export function AdminNav({ badges }: { badges: Record<string, number> }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex lg:flex-col gap-1 lg:gap-6 overflow-x-auto max-lg:-mx-5 max-lg:px-5 max-lg:pb-3">
      {GROUPS.map((g, i) => (
        <ul key={i} className="flex lg:flex-col gap-1">
          {g.map((t) => {
            const here = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
            return (
              <li key={t.href}>
                <Link href={t.href} aria-current={here ? "page" : undefined} className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl font-semibold whitespace-nowrap hover:bg-sand aria-[current=page]:bg-marigold">
                  {t.label}
                  {badges[t.href] ? (
                    <span className="bg-clay text-canvas text-[0.8rem] rounded-full min-w-6 h-6 px-1.5 grid place-items-center">
                      {badges[t.href]}
                      <span className="sr-only"> new</span>
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      ))}
    </nav>
  );
}
