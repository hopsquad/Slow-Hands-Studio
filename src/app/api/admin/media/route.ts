import { NextResponse } from "next/server";
import { getSession } from "@/lib/server/auth";
import { MAX_UPLOAD, saveImage } from "@/lib/server/media";

export const runtime = "nodejs";

// One photo per request. Only a signed-in admin can upload.
export async function POST(req: Request) {
  if (!(await getSession())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD + 100_000) return NextResponse.json({ error: "That photo is over 20 MB. Try a smaller one." }, { status: 413 });
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > MAX_UPLOAD) return NextResponse.json({ error: "Pick a photo under 20 MB." }, { status: 400 });
    const photo = await saveImage(Buffer.from(await file.arrayBuffer()), String(form.get("alt") ?? "").slice(0, 200), form.get("gallery") === "1");
    return NextResponse.json(photo);
  } catch (err) {
    console.error("[media] upload failed", err);
    return NextResponse.json({ error: "We couldn't read that photo. Try a JPG or PNG." }, { status: 400 });
  }
}
