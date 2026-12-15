import sharp from "sharp";
import { db } from "./db";

export const MAX_UPLOAD = 20 * 1024 * 1024;
const WIDTHS = { small: 480, medium: 1000, large: 1800 } as const;
export type MediaSize = keyof typeof WIDTHS;

// Re-encodes every upload. That proves it is really an image, fixes rotation, and drops hidden data such as GPS location.
export async function saveImage(bytes: Buffer, alt: string, inGallery: boolean) {
  const meta = await sharp(bytes, { limitInputPixels: 80_000_000 }).metadata();
  if (!meta.format || !["jpeg", "png", "webp", "heif", "avif"].includes(meta.format)) throw new Error("unsupported");
  const make = (width: number) => sharp(bytes, { limitInputPixels: 80_000_000 }).rotate().resize({ width, height: width * 2, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const small = await make(WIDTHS.small);
  const medium = await make(WIDTHS.medium);
  const large = await make(WIDTHS.large);
  return db.media.create({
    data: { alt, inGallery, width: large.info.width, height: large.info.height, small: new Uint8Array(small.data), medium: new Uint8Array(medium.data), large: new Uint8Array(large.data) },
    select: { id: true, alt: true, width: true, height: true },
  });
}

export type Photo = { id: string; alt: string; width: number; height: number };
const PHOTO = { id: true, alt: true, width: true, height: true } as const;

export async function photosById(ids: string[]): Promise<Map<string, Photo>> {
  const wanted = [...new Set(ids.filter(Boolean))];
  if (!wanted.length) return new Map();
  const rows = await db.media.findMany({ where: { id: { in: wanted } }, select: PHOTO });
  return new Map(rows.map((r) => [r.id, r]));
}

export const galleryPhotos = (take = 60): Promise<Photo[]> => db.media.findMany({ where: { inGallery: true }, orderBy: [{ sort: "asc" }, { createdAt: "desc" }], take, select: PHOTO });
