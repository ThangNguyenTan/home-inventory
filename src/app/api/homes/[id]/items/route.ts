import { NextResponse } from "next/server";
import { generateEntityId } from "@/lib/auth/crypto";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import type { HouseholdItem } from "@/lib/domain/types";
import { createItemSchema } from "@/lib/domain/validation";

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
    const parsed = createItemSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid item." },
        { status: 400 },
      );
    }

    const household = await db.getHousehold(id);
    if (!household) {
      return NextResponse.json({ error: "Home not found." }, { status: 404 });
    }

    const maxOrder = household.items.reduce(
      (max, item) => Math.max(max, item.order),
      -1,
    );
    const roomExists = household.rooms.some((r) => r.id === parsed.data.roomId);
    const newItem: HouseholdItem = {
      id: generateEntityId("item"),
      name: parsed.data.name,
      roomId: roomExists ? parsed.data.roomId : (household.rooms[0]?.id ?? "bathroom"),
      icon: parsed.data.icon,
      photoDataUrl: parsed.data.photoDataUrl,
      ...(parsed.data.buyNote?.trim() ? { buyNote: parsed.data.buyNote.trim() } : {}),
      ...(parsed.data.shopTag ? { shopTag: parsed.data.shopTag } : {}),
      updatedByName: user.displayName,
      trackingMode: parsed.data.trackingMode,
      quantity: parsed.data.quantity ?? 1,
      unitLabel: parsed.data.unitLabel ?? "pack",
      lowThreshold: parsed.data.lowThreshold ?? 1,
      restockTarget: Math.max(1, parsed.data.restockTarget ?? 2),
      levelStatus: parsed.data.levelStatus ?? "plenty",
      order: maxOrder + 1,
      updatedAt: new Date().toISOString(),
    };

    const saved = await db.saveHousehold({
      ...household,
      items: [...household.items, newItem],
    });
    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    console.error("POST /api/homes/[id]/items failed:", err);
    return NextResponse.json({ error: "Could not add item." }, { status: 500 });
  }
}
