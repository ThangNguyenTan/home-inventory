import { NextResponse } from "next/server";
import { normalizeInviteCode } from "@/lib/auth/crypto";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

type RouteContext = { params: Promise<{ code: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Sign in first to accept this invite." }, { status: 401 });
    }

    const { code: rawCode } = await context.params;
    const code = normalizeInviteCode(rawCode);
    const db = getDb();
    const invite = await db.getInvitationByCode(code);
    if (!invite || invite.revokedAt || invite.acceptedBy) {
      return NextResponse.json(
        { error: "This invite is invalid or already used." },
        { status: 404 },
      );
    }
    if (Date.parse(invite.expiresAt) <= Date.now()) {
      return NextResponse.json(
        { error: "This invite has expired." },
        { status: 410 },
      );
    }
    if (invite.invitedEmail && invite.invitedEmail !== user.email) {
      return NextResponse.json(
        { error: "This invite belongs to a different email address." },
        { status: 403 },
      );
    }

    await db.acceptInvitation(invite.id, invite.householdId, user.id, invite.role);
    const [household, households, pendingInvites] = await Promise.all([
      db.getHousehold(invite.householdId),
      db.listUserHouseholds(user.id),
      db.listPendingInvitesForEmail(user.email),
    ]);

    return NextResponse.json({
      household,
      households,
      pendingInvites,
      activeHouseholdId: invite.householdId,
    });
  } catch (err) {
    console.error("POST /api/invitations/[code]/accept failed:", err);
    return NextResponse.json(
      { error: "Could not accept this invite." },
      { status: 500 },
    );
  }
}
