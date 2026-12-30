import { NextResponse } from "next/server";
import { isValidToken, updateItemSchema } from "@/lib/domain/validation";
import { getStore } from "@/lib/storage";

type RouteContext = { params: Promise<{ token: string; id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { token, id } = await context.params;
    if (!isValidToken(token)) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = updateItemSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid item update." },
        { status: 400 },
      );
    }

    const store = getStore();
    const household = await store.get(token);
    if (!household) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const idx = household.items.findIndex((item) => item.id === id);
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

    const updatedItem = {
      ...current,
      ...(updates.name !== undefined ? { name: updates.name } : {}),
      ...(updates.roomId !== undefined ? { roomId: updates.roomId } : {}),
      ...(updates.icon !== undefined ? { icon: updates.icon } : {}),
      ...(updates.trackingMode !== undefined
        ? { trackingMode: updates.trackingMode }
        : {}),
      ...(updates.quantity !== undefined ? { quantity: updates.quantity } : {}),
      ...(updates.unitLabel !== undefined ? { unitLabel: updates.unitLabel } : {}),
      ...(updates.lowThreshold !== undefined
        ? { lowThreshold: updates.lowThreshold }
        : {}),
      ...(updates.restockTarget !== undefined
        ? { restockTarget: updates.restockTarget }
        : {}),
      ...(updates.levelStatus !== undefined
        ? { levelStatus: updates.levelStatus }
        : {}),
      ...(updates.order !== undefined ? { order: updates.order } : {}),
      photoDataUrl: nextPhoto,
      buyNote: nextBuyNote,
      shopTag: nextShopTag,
      updatedAt: new Date().toISOString(),
    };

    const nextItems = [...household.items];
    nextItems[idx] = updatedItem;

    const saved = await store.save({
      ...household,
      items: nextItems,
    });

    return NextResponse.json(saved);
  } catch (err) {
    console.error("PATCH /api/household/[token]/items/[id] failed:", err);
    return NextResponse.json(
      { error: "Could not save this change." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { token, id } = await context.params;
    if (!isValidToken(token)) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const store = getStore();
    const household = await store.get(token);
    if (!household) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const nextItems = household.items.filter((item) => item.id !== id);
    if (nextItems.length === household.items.length) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    const saved = await store.save({
      ...household,
      items: nextItems,
    });

    return NextResponse.json(saved);
  } catch (err) {
    console.error("DELETE /api/household/[token]/items/[id] failed:", err);
    return NextResponse.json(
      { error: "Could not remove this item." },
      { status: 500 },
    );
  }
}
