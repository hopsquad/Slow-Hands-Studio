import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/site/Blocks";
import { ProductCard } from "@/components/site/Cards";
import { publishedProducts } from "@/lib/server/catalog";
import { getFeatures, getWords } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Handmade goods" };

export default async function GoodsPage() {
  const [features, words] = await Promise.all([getFeatures(), getWords()]);
  if (!features.goods) notFound();
  const goods = await publishedProducts();
  // Pieces that still need a home come first; the rest stay as a record of what has been made.
  const sorted = [...goods.filter((p) => p.left !== 0), ...goods.filter((p) => p.left === 0)];
  return (
    <>
      <PageTitle title={words.goodsTitle} text={words.goodsText} art="box" color="pink" />
      <section className="sh-wrap pb-24">
        {sorted.length ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-12 md:gap-x-6">
            {sorted.map((p) => (
              <ProductCard key={p.id} p={p} tall />
            ))}
          </div>
        ) : (
          <p className="sh-card text-lg max-w-2xl">The shelves are empty for the moment. New pieces are on the workbench.</p>
        )}
        <div className="sh-lavender rounded-[40px_32px_44px_30px] p-8 md:p-12 mt-20 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="sh-display sh-h2">Have something in mind?</h2>
            <p className="mt-3 text-[1.1rem] max-w-[46ch]">Tell us about the piece you're picturing and we'll see what we can make.</p>
          </div>
          <Link href="/contact?about=commission" className="sh-btn sh-btn-dark shrink-0">
            Ask about a custom piece
          </Link>
        </div>
      </section>
    </>
  );
}
