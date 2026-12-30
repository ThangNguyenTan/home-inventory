import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string; inviteId: string }> };

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const { id, inviteId } = await context.params;
    const db = getDb();
    const role = await db.getMemberRole(id, user.id);
    if (role !== "owner") {
      return NextResponse.json(
        { error: "Only an owner can cancel invites." },
        { status: 403 },
      );
    }
    await db.revokeInvitation(id, inviteId);
    const invitations = await db.listHouseholdInvitations(id);
    return NextResponse.json({ invitations });
  } catch (err) {
    console.error("DELETE /api/homes/[id]/invitations/[inviteId] failed:", err);
    return NextResponse.json(
      { error: "Could not cancel invite." },
      { status: 500 },
    );
  }
}
