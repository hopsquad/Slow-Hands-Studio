import type { MetadataRoute } from "next";
import { publishedProducts, upcomingWorkshops } from "@/lib/server/catalog";
import { appUrl } from "@/lib/server/env";
import { getFeatures } from "@/lib/server/settings";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const f = await getFeatures();
  const [workshops, goods] = await Promise.all([f.workshops ? upcomingWorkshops() : [], f.goods ? publishedProducts() : []]);
  const pages = ["", "/about", "/contact", "/policies", "/privacy", ...(f.workshops ? ["/workshops"] : []), ...(f.goods ? ["/goods"] : []), ...(f.privateEvents ? ["/private-events"] : [])];
  return [
    ...pages.map((p) => ({ url: `${appUrl()}${p}` })),
    ...workshops.filter((w) => !w.sample).map((w) => ({ url: `${appUrl()}/workshops/${w.slug}`, lastModified: w.updatedAt })),
    ...goods.filter((p) => !p.sample).map((p) => ({ url: `${appUrl()}/goods/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
