import type { Metadata } from "next";
import { unsubscribe } from "../actions";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string; done?: string }> }) {
  const { t = "", done } = await searchParams;
  return (
    <section className="sh-wrap py-20 md:py-28 max-w-2xl">
      <h1 className="sh-display sh-h2">{done ? "You're off the list" : "Leave the good things list?"}</h1>
      <p className="sh-lead mt-5 mb-8">{done ? "No hard feelings. The door's always open." : "You won't get any more newsletters from us. Emails about your own bookings still arrive."}</p>
      {done ? null : (
        <form action={unsubscribe}>
          <input type="hidden" name="token" value={t} />
          <button type="submit" className="sh-btn sh-btn-main">
            Take me off the list
          </button>
        </form>
      )}
    </section>
  );
}
