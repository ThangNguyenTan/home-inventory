import { NextResponse } from "next/server";
import {
  generateEntityId,
  hashPassword,
  normalizeEmail,
  normalizeInviteCode,
} from "@/lib/auth/crypto";
import { attachSessionCookie, issueSession } from "@/lib/auth/session";
import { toPublicUser } from "@/lib/auth/types";
import { getDb } from "@/lib/db";
import { createStarterHouseholdData } from "@/lib/domain/stock";
import { registerSchema } from "@/lib/domain/validation";

export async function POST(request: Request) {
  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid account details." },
        { status: 400 },
      );
    }

    const db = getDb();
    const email = normalizeEmail(parsed.data.email);
    const existing = await db.getUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    let validInvite = null;
    if (parsed.data.inviteCode) {
      const code = normalizeInviteCode(parsed.data.inviteCode);
      const invite = await db.getInvitationByCode(code);
      if (!invite || invite.revokedAt || invite.acceptedBy) {
        return NextResponse.json(
          { error: "That invite code is invalid or already used." },
          { status: 400 },
        );
      }
      if (Date.parse(invite.expiresAt) <= Date.now()) {
        return NextResponse.json(
          { error: "That invite code has expired." },
          { status: 400 },
        );
      }
      if (invite.invitedEmail && invite.invitedEmail !== email) {
        return NextResponse.json(
          { error: "This invite was sent to a different email address." },
          { status: 403 },
        );
      }
      validInvite = invite;
    }

    const user = await db.createUser({
      id: generateEntityId("usr"),
      email,
      displayName: parsed.data.displayName,
      passwordHash: hashPassword(parsed.data.password),
    });

    let activeHouseholdId: string;
    if (validInvite) {
      await db.acceptInvitation(
        validInvite.id,
        validInvite.householdId,
        user.id,
        validInvite.role,
      );
      activeHouseholdId = validInvite.householdId;
    } else {
      const homeId = generateEntityId("home");
      const starter = createStarterHouseholdData(
        homeId,
        parsed.data.starterPack ?? true,
        parsed.data.homeName || "Our Home",
      );
      await db.createHousehold(starter, user.id);
      activeHouseholdId = homeId;
    }

    const sessionToken = await issueSession(user.id);
    const households = await db.listUserHouseholds(user.id);
    const pendingInvites = await db.listPendingInvitesForEmail(email);

    const response = NextResponse.json(
      {
        user: toPublicUser(user),
        sessionToken,
        households,
        pendingInvites,
        activeHouseholdId,
      },
      { status: 201 },
    );
    attachSessionCookie(response, sessionToken);
    return response;
  } catch (err) {
    console.error("POST /api/auth/register failed:", err);
    return NextResponse.json(
      { error: "Could not create your account right now." },
      { status: 500 },
    );
  }
}
