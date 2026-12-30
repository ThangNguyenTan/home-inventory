import { NextResponse } from "next/server";
import { generateEntityId } from "@/lib/auth/crypto";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import type { Room } from "@/lib/domain/types";
import { createRoomSchema } from "@/lib/domain/validation";

type RouteContext = { params: Promise<{ id: string }> };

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

    const rawBody = await request.json().catch(() => null);
    const parsed = createRoomSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter a room name." },
        { status: 400 },
      );
    }

    const household = await db.getHousehold(id);
    if (!household) {
      return NextResponse.json({ error: "Home not found." }, { status: 404 });
    }

    const existing = household.rooms.find(
      (r) => r.name.toLowerCase() === parsed.data.name.toLowerCase(),
    );
    if (existing) {
      return NextResponse.json(household);
    }

    const maxOrder = household.rooms.reduce((max, r) => Math.max(max, r.order), -1);
    const room: Room = {
      id: generateEntityId("room"),
      name: parsed.data.name,
      order: maxOrder + 1,
    };
    const saved = await db.saveHousehold({
      ...household,
      rooms: [...household.rooms, room],
    });
    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    console.error("POST /api/homes/[id]/rooms failed:", err);
    return NextResponse.json({ error: "Could not add room." }, { status: 500 });
  }
}
