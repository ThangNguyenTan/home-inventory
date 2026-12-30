import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { batchUpdateItemsSchema } from "@/lib/domain/validation";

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
    const parsed = batchUpdateItemsSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid batch update." },
        { status: 400 },
      );
    }

    const household = await db.getHousehold(id);
    if (!household) {
      return NextResponse.json({ error: "Home not found." }, { status: 404 });
    }

    const now = new Date().toISOString();
    const patchMap = new Map(parsed.data.updates.map((u) => [u.itemId, u.patch]));
    let changed = false;

    const nextItems = household.items.map((current) => {
      const updates = patchMap.get(current.id);
      if (!updates) {
        return current;
      }
      changed = true;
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

      return {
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
        updatedAt: now,
      };
    });

    if (!changed) {
      return NextResponse.json(household);
    }

    const saved = await db.saveHousehold({ ...household, items: nextItems });
    return NextResponse.json(saved);
  } catch (err) {
    console.error("POST /api/homes/[id]/items/batch failed:", err);
    return NextResponse.json(
      { error: "Could not save batch updates." },
      { status: 500 },
    );
  }
}
