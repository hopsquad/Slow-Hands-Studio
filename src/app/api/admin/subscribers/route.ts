import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { appUrl } from "@/lib/server/env";

// A leading quote stops spreadsheet apps from running a cell that starts like a formula.
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

export async function GET() {
  if (!(await getSession())) return new Response("Not found", { status: 404 });
  const rows = await db.subscriber.findMany({ where: { unsubscribedAt: null }, orderBy: { createdAt: "asc" } });
  const body = [["email", "joined", "unsubscribe_link"], ...rows.map((r) => [r.email, r.createdAt.toISOString().slice(0, 10), `${appUrl()}/unsubscribe?t=${r.token}`])].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="good-things-list.csv"', "Cache-Control": "private, no-store" } });
}
