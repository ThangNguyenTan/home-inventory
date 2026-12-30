import { NextResponse } from "next/server";
import type { HouseholdItem } from "@/lib/domain/types";
import { createItemSchema, isValidToken } from "@/lib/domain/validation";
import { generateId, getStore } from "@/lib/storage";

type RouteContext = { params: Promise<{ token: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const { token } = await context.params;
    if (!isValidToken(token)) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = createItemSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid item details." },
        { status: 400 },
      );
    }

    const store = getStore();
    const household = await store.get(token);
    if (!household) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const maxOrder = household.items.reduce(
      (max, item) => Math.max(max, item.order),
      -1,
    );
    const roomExists = household.rooms.some(
      (room) => room.id === parsed.data.roomId,
    );
    const resolvedRoomId = roomExists
      ? parsed.data.roomId
      : (household.rooms[0]?.id ?? "bathroom");

    const newItem: HouseholdItem = {
      id: generateId("item"),
      name: parsed.data.name,
      roomId: resolvedRoomId,
      icon: parsed.data.icon,
      photoDataUrl: parsed.data.photoDataUrl,
      ...(parsed.data.buyNote?.trim() ? { buyNote: parsed.data.buyNote.trim() } : {}),
      ...(parsed.data.shopTag ? { shopTag: parsed.data.shopTag } : {}),
      trackingMode: parsed.data.trackingMode,
      quantity: parsed.data.quantity ?? 1,
      unitLabel: parsed.data.unitLabel ?? "pack",
      lowThreshold: parsed.data.lowThreshold ?? 1,
      restockTarget: Math.max(1, parsed.data.restockTarget ?? 2),
      levelStatus: parsed.data.levelStatus ?? "plenty",
      order: maxOrder + 1,
      updatedAt: new Date().toISOString(),
    };

    const saved = await store.save({
      ...household,
      items: [...household.items, newItem],
    });

    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    console.error("POST /api/household/[token]/items failed:", err);
    return NextResponse.json(
      { error: "Could not add this item." },
      { status: 500 },
    );
  }
}
