import { NextResponse } from "next/server";
import { hashToken } from "@/lib/auth/crypto";
import { clearSessionCookie, extractSessionToken } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const token = extractSessionToken(request);
    if (token) {
      await getDb().deleteSessionByHash(hashToken(token));
    }
    const response = NextResponse.json({ ok: true });
    clearSessionCookie(response);
    return response;
  } catch (err) {
    console.error("POST /api/auth/logout failed:", err);
    const response = NextResponse.json({ ok: true });
    clearSessionCookie(response);
    return response;
  }
}
