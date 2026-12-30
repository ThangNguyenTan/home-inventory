import { NextResponse } from "next/server";
import { createStarterItems } from "@/lib/domain/stock";
import { isValidToken, updateHouseholdSchema } from "@/lib/domain/validation";
import { getStore } from "@/lib/storage";

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { token } = await context.params;
    if (!isValidToken(token)) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const household = await getStore().get(token);
    if (!household) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    return NextResponse.json(household, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("GET /api/household/[token] failed:", err);
    return NextResponse.json(
      { error: "Could not load your home list." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { token } = await context.params;
    if (!isValidToken(token)) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = updateHouseholdSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update request." },
        { status: 400 },
      );
    }

    const store = getStore();
    const household = await store.get(token);
    if (!household) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const nextHousehold = { ...household };
    if (parsed.data.name) {
      nextHousehold.name = parsed.data.name;
    }
    if (parsed.data.loadStarterPack && nextHousehold.items.length === 0) {
      nextHousehold.items = createStarterItems();
    }

    const saved = await store.save(nextHousehold);
    return NextResponse.json(saved);
  } catch (err) {
    console.error("PATCH /api/household/[token] failed:", err);
    return NextResponse.json(
      { error: "Could not update your home list." },
      { status: 500 },
    );
  }
}
