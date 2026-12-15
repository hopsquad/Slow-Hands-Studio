import { NextResponse } from "next/server";

// Railway healthcheck. Deliberately does not touch the database so a slow Postgres start does not fail the deploy.
export function GET() {
  return NextResponse.json({ ok: true });
}
