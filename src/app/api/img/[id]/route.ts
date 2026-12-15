import { db } from "@/lib/server/db";

export const runtime = "nodejs";

// A photo never changes after upload, so browsers can keep it for good.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = new URL(req.url).searchParams.get("s");
  const size = s === "small" || s === "large" ? s : "medium";
  const row = await db.media.findUnique({ where: { id }, select: { small: size === "small", medium: size === "medium", large: size === "large" } });
  const bytes = row?.[size];
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
}
