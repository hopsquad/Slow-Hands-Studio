import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/server/env";
import { getBusiness } from "@/lib/server/settings";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { searchable } = await getBusiness();
  if (!searchable) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: ["/", "/api/img/"], disallow: ["/admin", "/api/", "/b/", "/o/"] }, sitemap: `${appUrl()}/sitemap.xml` };
}
