import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Flash, type FlashParams } from "@/components/admin/Flash";
import { Input } from "@/components/admin/ui";
import { Logo } from "@/components/site/Shell";
import { getSession } from "@/lib/server/auth";
import { getBusiness } from "@/lib/server/settings";
import { login } from "../actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: FlashParams }) {
  if (await getSession()) redirect("/admin");
  const flash = await searchParams;
  return (
    <main className="min-h-screen grid place-items-center px-5 py-10 bg-sand">
      <div className="w-full max-w-sm [&>img]:mx-auto [&>img]:mb-8">
        <Logo biz={await getBusiness()} big />
        <div className="sh-card !p-8">
          <h1 className="sh-display text-4xl mb-6">Welcome back</h1>
          <Flash {...flash} />
          <form action={login} className="space-y-4">
            <Input label="Email" name="email" type="email" required autoComplete="username" />
            <Input label="Password" name="password" type="password" required autoComplete="current-password" />
            <button type="submit" className="sh-btn sh-btn-main w-full">
              Sign in
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
