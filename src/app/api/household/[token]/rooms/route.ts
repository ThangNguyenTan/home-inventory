import { NextResponse } from "next/server";
import type { Room } from "@/lib/domain/types";
import { createRoomSchema, isValidToken } from "@/lib/domain/validation";
import { generateId, getStore } from "@/lib/storage";

type RouteContext = { params: Promise<{ token: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const { token } = await context.params;
    if (!isValidToken(token)) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = createRoomSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Enter a room name." },
        { status: 400 },
      );
    }

    const store = getStore();
    const household = await store.get(token);
    if (!household) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const existing = household.rooms.find(
      (room) => room.name.toLowerCase() === parsed.data.name.toLowerCase(),
    );
    if (existing) {
      return NextResponse.json(household);
    }

    const maxOrder = household.rooms.reduce(
      (max, room) => Math.max(max, room.order),
      -1,
    );
    const newRoom: Room = {
      id: generateId("room"),
      name: parsed.data.name,
      order: maxOrder + 1,
    };

    const saved = await store.save({
      ...household,
      rooms: [...household.rooms, newRoom],
    });

    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    console.error("POST /api/household/[token]/rooms failed:", err);
    return NextResponse.json(
      { error: "Could not add this room." },
      { status: 500 },
    );
  }
}
