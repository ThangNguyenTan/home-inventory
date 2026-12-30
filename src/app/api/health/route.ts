import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    await db.ping();
    return NextResponse.json(
      { ok: true, database: db.kind },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("GET /api/health failed:", err);
    return NextResponse.json(
      { ok: false, error: "Database connection failed." },
      { status: 500 },
    );
  }
}
