import { NextResponse } from "next/server";
import { normalizeInviteCode } from "@/lib/auth/crypto";
import { getDb } from "@/lib/db";

type RouteContext = { params: Promise<{ code: string }> };

function maskEmail(email: string | null): string | null {
  if (!email) return null;
  const [local, domain] = email.split("@");
  if (!local || !domain) return null;
  return `${local.slice(0, 2)}***@${domain}`;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { code: rawCode } = await context.params;
    const code = normalizeInviteCode(rawCode);
    const invite = await getDb().getInvitationByCode(code);
    if (!invite || invite.revokedAt || invite.acceptedBy) {
      return NextResponse.json(
        { valid: false, error: "Invite not found or already used." },
        { status: 404 },
      );
    }
    const expired = Date.parse(invite.expiresAt) <= Date.now();
    return NextResponse.json({
      valid: !expired,
      expired,
      code: invite.code,
      householdName: invite.householdName ?? "Home Shelf",
      createdByName: invite.createdByName ?? "Member",
      role: invite.role,
      invitedEmailHint: maskEmail(invite.invitedEmail),
    });
  } catch (err) {
    console.error("GET /api/invitations/[code] failed:", err);
    return NextResponse.json(
      { valid: false, error: "Could not check invite." },
      { status: 500 },
    );
  }
}
