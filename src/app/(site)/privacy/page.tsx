import type { Metadata } from "next";
import Link from "next/link";
import { getBusiness } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Privacy" };

export default async function PrivacyPage() {
  const biz = await getBusiness();
  return (
    <article className="sh-wrap pt-8 md:pt-14 pb-24">
      <h1 className="sh-display sh-h1 mb-10">Privacy</h1>
      <div className="sh-prose max-w-[64ch] text-[1.06rem]">
        <p>{biz.name} keeps only what it needs to run workshops and send you things.</p>
        <h2>What we keep</h2>
        <p>The name, email, phone number, address and notes you type into a form here, along with your bookings and orders.</p>
        <h2>Who else sees it</h2>
        <p>Card payments are handled by Stripe, and we never see your card number. Emails go out through Resend. The site runs on Railway. We don't sell your details to anyone.</p>
        <h2>Cookies</h2>
        <p>There are no tracking or advertising cookies on this site.</p>
        <h2>Emails</h2>
        <p>You only get the newsletter if you sign up for it, and you can leave whenever you like.</p>
        <h2>Your details, your call</h2>
        <p>
          To see, fix or delete what we have about you,{" "}
          <Link href="/contact" className="sh-link">
            send us a note
          </Link>
          .
        </p>
      </div>
    </article>
  );
}
