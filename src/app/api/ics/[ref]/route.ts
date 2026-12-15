import { safeEqual } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { bookingLink } from "@/lib/server/messaging";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export async function GET(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const b = await db.booking.findUnique({ where: { ref }, include: { workshop: true } });
  if (!b || b.status !== "confirmed" || !safeEqual(new URL(req.url).searchParams.get("t") ?? "", b.token)) return new Response("Not found", { status: 404 });
  const w = b.workshop;
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Slow Hands Studio//Workshops//EN",
    "BEGIN:VEVENT",
    `UID:${b.ref}@slowhandsstudio`,
    `DTSTAMP:${utc(new Date())}`,
    `DTSTART:${utc(w.startsAt)}`,
    `DTEND:${utc(w.endsAt)}`,
    `SUMMARY:${esc(w.title)}`,
    `LOCATION:${esc([w.venue, w.address].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${esc(`Your booking: ${bookingLink(b)}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  return new Response(body, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${b.ref}.ics"`, "Cache-Control": "private, no-store" } });
}
