import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { updateMemberRoleSchema } from "@/lib/domain/validation";

type RouteContext = { params: Promise<{ id: string; userId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const { id, userId } = await context.params;
    const db = getDb();
    const role = await db.getMemberRole(id, user.id);
    if (role !== "owner") {
      return NextResponse.json(
        { error: "Only an owner can change member roles." },
        { status: 403 },
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = updateMemberRoleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }

    const members = await db.listMembers(id);
    const target = members.find((m) => m.userId === userId);
    if (!target) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    const ownerCount = members.filter((m) => m.role === "owner").length;
    if (target.role === "owner" && parsed.data.role === "member" && ownerCount <= 1) {
      return NextResponse.json(
        { error: "Keep at least one owner in the home." },
        { status: 400 },
      );
    }

    await db.updateMemberRole(id, userId, parsed.data.role);
    const updatedMembers = await db.listMembers(id);
    return NextResponse.json({ members: updatedMembers });
  } catch (err) {
    console.error("PATCH /api/homes/[id]/members/[userId] failed:", err);
    return NextResponse.json(
      { error: "Could not update member role." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const { id, userId } = await context.params;
    const db = getDb();
    const role = await db.getMemberRole(id, user.id);
    if (!role) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }
    const isSelf = user.id === userId;
    if (!isSelf && role !== "owner") {
      return NextResponse.json(
        { error: "Only an owner can remove other members." },
        { status: 403 },
      );
    }

    const members = await db.listMembers(id);
    const target = members.find((m) => m.userId === userId);
    if (!target) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    const ownerCount = members.filter((m) => m.role === "owner").length;
    if (target.role === "owner" && ownerCount <= 1) {
      return NextResponse.json(
        { error: "Keep at least one owner in the home." },
        { status: 400 },
      );
    }

    await db.removeMember(id, userId);
    const updatedMembers = await db.listMembers(id);
    return NextResponse.json({ members: updatedMembers });
  } catch (err) {
    console.error("DELETE /api/homes/[id]/members/[userId] failed:", err);
    return NextResponse.json(
      { error: "Could not remove member." },
      { status: 500 },
    );
  }
}
