import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { updateItemSchema } from "@/lib/domain/validation";

type RouteContext = { params: Promise<{ id: string; itemId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const { id, itemId } = await context.params;
    const db = getDb();
    const role = await db.getMemberRole(id, user.id);
    if (!role) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = updateItemSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update." },
        { status: 400 },
      );
    }

    const household = await db.getHousehold(id);
    if (!household) {
      return NextResponse.json({ error: "Home not found." }, { status: 404 });
    }

    const idx = household.items.findIndex((i) => i.id === itemId);
    if (idx === -1) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    const current = household.items[idx];
    const updates = parsed.data;
    const nextPhoto =
      updates.photoDataUrl === null
        ? undefined
        : updates.photoDataUrl !== undefined
          ? updates.photoDataUrl
          : current.photoDataUrl;
    const nextBuyNote =
      updates.buyNote === null
        ? undefined
        : updates.buyNote !== undefined
          ? updates.buyNote.trim() || undefined
          : current.buyNote;
    const nextShopTag =
      updates.shopTag === null
        ? undefined
        : updates.shopTag !== undefined
          ? updates.shopTag
          : current.shopTag;

    const nextItems = [...household.items];
    nextItems[idx] = {
      ...current,
      ...(updates.name !== undefined ? { name: updates.name } : {}),
      ...(updates.roomId !== undefined ? { roomId: updates.roomId } : {}),
      ...(updates.icon !== undefined ? { icon: updates.icon } : {}),
      ...(updates.trackingMode !== undefined ? { trackingMode: updates.trackingMode } : {}),
      ...(updates.quantity !== undefined ? { quantity: updates.quantity } : {}),
      ...(updates.unitLabel !== undefined ? { unitLabel: updates.unitLabel } : {}),
      ...(updates.lowThreshold !== undefined ? { lowThreshold: updates.lowThreshold } : {}),
      ...(updates.restockTarget !== undefined ? { restockTarget: updates.restockTarget } : {}),
      ...(updates.levelStatus !== undefined ? { levelStatus: updates.levelStatus } : {}),
      ...(updates.order !== undefined ? { order: updates.order } : {}),
      photoDataUrl: nextPhoto,
      buyNote: nextBuyNote,
      shopTag: nextShopTag,
      updatedByName: user.displayName,
      updatedAt: new Date().toISOString(),
    };

    const saved = await db.saveHousehold({ ...household, items: nextItems });
    return NextResponse.json(saved);
  } catch (err) {
    console.error("PATCH /api/homes/[id]/items/[itemId] failed:", err);
    return NextResponse.json({ error: "Could not save item." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const { id, itemId } = await context.params;
    const db = getDb();
    const role = await db.getMemberRole(id, user.id);
    if (!role) {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }

    const household = await db.getHousehold(id);
    if (!household) {
      return NextResponse.json({ error: "Home not found." }, { status: 404 });
    }

    const nextItems = household.items.filter((i) => i.id !== itemId);
    if (nextItems.length === household.items.length) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }
    const saved = await db.saveHousehold({ ...household, items: nextItems });
    return NextResponse.json(saved);
  } catch (err) {
    console.error("DELETE /api/homes/[id]/items/[itemId] failed:", err);
    return NextResponse.json({ error: "Could not remove item." }, { status: 500 });
  }
}
