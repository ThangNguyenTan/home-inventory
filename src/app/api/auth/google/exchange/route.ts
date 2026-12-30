import { NextResponse } from "next/server";
import { hashToken } from "@/lib/auth/crypto";
import { attachSessionCookie, issueSession } from "@/lib/auth/session";
import { toPublicUser } from "@/lib/auth/types";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
    const rawCode = typeof body?.code === "string" ? body.code.trim() : "";
    if (!rawCode) {
      return NextResponse.json(
        { error: "Missing sign-in code." },
        { status: 400 },
      );
    }

    const db = getDb();
    const exchanged = await db.consumeOAuthExchangeCode(hashToken(rawCode));
    if (!exchanged) {
      return NextResponse.json(
        { error: "Sign-in code expired or already used." },
        { status: 401 },
      );
    }

    const user = await db.getUserById(exchanged.userId);
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const sessionToken = await issueSession(user.id);
    const [households, pendingInvites] = await Promise.all([
      db.listUserHouseholds(user.id),
      db.listPendingInvitesForEmail(user.email),
    ]);

    const response = NextResponse.json({
      user: toPublicUser(user),
      sessionToken,
      households,
      pendingInvites,
      activeHouseholdId: exchanged.activeHouseholdId ?? households[0]?.id ?? null,
    });
    attachSessionCookie(response, sessionToken);
    return response;
  } catch (err) {
    console.error("POST /api/auth/google/exchange failed:", err);
    return NextResponse.json(
      { error: "Could not finish Google sign-in." },
      { status: 500 },
    );
  }
}
