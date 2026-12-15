import type { Workshop } from "@prisma/client";
import { db } from "./db";
import { seatsLeft } from "./bookings";
import { productAvailability, type ProductWithVariants } from "./orders";
import { photosById, type Photo } from "./media";
import { workshopState, type WorkshopState } from "../inventory";

export type WorkshopView = Workshop & { left: number; state: WorkshopState; photos: Photo[] };
export type ProductView = ProductWithVariants & { left: number | null; leftBy: Record<string, number>; photos: Photo[] };

async function viewWorkshops(rows: Workshop[]): Promise<WorkshopView[]> {
  const [left, photos] = await Promise.all([seatsLeft(rows), photosById(rows.flatMap((r) => r.photoIds))]);
  const now = new Date();
  return rows.map((w) => {
    const n = left.get(w.id) ?? 0;
    return { ...w, left: n, state: workshopState(w, n, now), photos: w.photoIds.flatMap((id) => photos.get(id) ?? []) };
  });
}

async function viewProducts(rows: ProductWithVariants[]): Promise<ProductView[]> {
  const photos = await photosById(rows.flatMap((r) => r.photoIds));
  return Promise.all(
    rows.map(async (p) => {
      const a = await productAvailability(p);
      return { ...p, left: a.whole, leftBy: Object.fromEntries(a.byVariant), photos: p.photoIds.flatMap((id) => photos.get(id) ?? []) };
    }),
  );
}

// Public lists fall back to empty when the database is unreachable, so a page still renders.
async function orEmpty<T>(what: string, run: () => Promise<T[]>): Promise<T[]> {
  try {
    return await run();
  } catch (err) {
    console.error(`[catalog] ${what} failed`, err);
    return [];
  }
}

export const upcomingWorkshops = (take = 50) =>
  orEmpty("workshops", async () => viewWorkshops(await db.workshop.findMany({ where: { status: "published", endsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" }, take })));

export async function workshopBySlug(slug: string): Promise<WorkshopView | null> {
  const w = await db.workshop.findFirst({ where: { slug, status: "published" } });
  return w ? (await viewWorkshops([w]))[0] : null;
}

const PRODUCT = { variants: { orderBy: { sort: "asc" } } } as const;
export const publishedProducts = (opts: { featured?: boolean; take?: number } = {}) =>
  orEmpty("products", async () =>
    viewProducts(await db.product.findMany({ where: { status: "published", ...(opts.featured ? { featured: true } : {}) }, orderBy: [{ sort: "asc" }, { createdAt: "desc" }], take: opts.take ?? 100, include: PRODUCT })),
  );

export async function productBySlug(slug: string): Promise<ProductView | null> {
  const p = await db.product.findFirst({ where: { slug, status: "published" }, include: PRODUCT });
  return p ? (await viewProducts([p]))[0] : null;
}

export const testimonials = () => orEmpty("testimonials", () => db.testimonial.findMany({ where: { visible: true }, orderBy: [{ sort: "asc" }, { createdAt: "desc" }], take: 9 }));

export async function hasSamples(): Promise<boolean> {
  try {
    const [w, p] = await Promise.all([db.workshop.count({ where: { sample: true, status: "published" } }), db.product.count({ where: { sample: true, status: "published" } })]);
    return w + p > 0;
  } catch {
    return false;
  }
}
