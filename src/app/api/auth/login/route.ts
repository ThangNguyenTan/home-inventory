import { NextResponse } from "next/server";
import { normalizeEmail, verifyPassword } from "@/lib/auth/crypto";
import { attachSessionCookie, issueSession } from "@/lib/auth/session";
import { toPublicUser } from "@/lib/auth/types";
import { getDb } from "@/lib/db";
import { loginSchema } from "@/lib/domain/validation";

export async function POST(request: Request) {
  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter email and password." },
        { status: 400 },
      );
    }

    const db = getDb();
    const email = normalizeEmail(parsed.data.email);
    const user = await db.getUserByEmail(email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Email or password is incorrect." },
        { status: 401 },
      );
    }

    const sessionToken = await issueSession(user.id);
    const households = await db.listUserHouseholds(user.id);
    const pendingInvites = await db.listPendingInvitesForEmail(email);

    const response = NextResponse.json({
      user: toPublicUser(user),
      sessionToken,
      households,
      pendingInvites,
      activeHouseholdId: households[0]?.id ?? null,
    });
    attachSessionCookie(response, sessionToken);
    return response;
  } catch (err) {
    console.error("POST /api/auth/login failed:", err);
    return NextResponse.json(
      { error: "Could not sign in right now." },
      { status: 500 },
    );
  }
}
