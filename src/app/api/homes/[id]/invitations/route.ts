import { NextResponse } from "next/server";
import {
  generateEntityId,
  generateInviteCode,
  normalizeEmail,
} from "@/lib/auth/crypto";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { createInviteSchema } from "@/lib/domain/validation";

type RouteContext = { params: Promise<{ id: string }> };

const INVITE_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const { id } = await context.params;
    const db = getDb();
    const role = await db.getMemberRole(id, user.id);
    if (!role) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }
    if (role !== "owner") {
      return NextResponse.json(
        { error: "Only an owner can invite new accounts." },
        { status: 403 },
      );
    }

    const rawBody = await request.json().catch(() => ({}));
    const parsed = createInviteSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid invite details." },
        { status: 400 },
      );
    }

    const invitedEmail = parsed.data.invitedEmail
      ? normalizeEmail(parsed.data.invitedEmail)
      : null;

    const invitation = await db.createInvitation({
      id: generateEntityId("inv"),
      householdId: id,
      code: generateInviteCode(),
      invitedEmail,
      role: parsed.data.role,
      createdBy: user.id,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
    });

    const invitations = await db.listHouseholdInvitations(id);
    return NextResponse.json({ invitation, invitations }, { status: 201 });
  } catch (err) {
    console.error("POST /api/homes/[id]/invitations failed:", err);
    return NextResponse.json(
      { error: "Could not create invite." },
      { status: 500 },
    );
  }
}
