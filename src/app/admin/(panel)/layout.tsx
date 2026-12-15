import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logo } from "@/components/site/Shell";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getBusiness } from "@/lib/server/settings";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Studio admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [biz, inbox, orders] = await Promise.all([getBusiness(), db.inquiry.count({ where: { status: "new" } }), db.order.count({ where: { status: "requested" } })]);
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <header className="bg-paper border-b lg:border-b-0 lg:border-r border-line px-5 py-3 lg:p-6 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="flex lg:block items-center justify-between gap-3 lg:mb-8">
          <Link href="/admin" aria-label="Admin home">
            <Logo biz={biz} />
          </Link>
          <div className="flex gap-4 lg:mt-4 text-[0.92rem] font-semibold">
            <Link href="/" className="underline underline-offset-4 py-2.5">
              See the site
            </Link>
            <form action={logout}>
              <button type="submit" className="underline underline-offset-4 py-2.5 cursor-pointer">
                Sign out
              </button>
            </form>
          </div>
        </div>
        <AdminNav badges={{ "/admin/inquiries": inbox, "/admin/orders": orders }} />
      </header>
      <main className="px-5 pt-7 pb-32 md:px-10 lg:py-10 max-w-[1120px] w-full min-w-0">{children}</main>
    </div>
  );
}
