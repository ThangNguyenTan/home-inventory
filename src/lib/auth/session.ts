import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { generateEntityId, generateSessionToken, hashToken } from "./crypto";
import type { UserPublic } from "./types";

export const SESSION_COOKIE_NAME = "hs_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;

function readCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

export function extractSessionToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return readCookieValue(request.headers.get("cookie"), SESSION_COOKIE_NAME);
}

export async function getAuthUser(request: Request): Promise<UserPublic | null> {
  const token = extractSessionToken(request);
  if (!token) return null;
  return getDb().getUserBySessionHash(hashToken(token));
}

export async function issueSession(userId: string): Promise<string> {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  await getDb().createSession({
    id: generateEntityId("sess"),
    tokenHash: hashToken(token),
    userId,
    expiresAt,
  });
  return token;
}

export function attachSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
