import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { createStarterItems } from "@/lib/domain/stock";
import { updateHouseholdSchema } from "@/lib/domain/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const { id } = await context.params;
    const db = getDb();
    const role = await db.getMemberRole(id, user.id);
    if (!role) {
      return NextResponse.json(
        { error: "You do not have access to this home." },
        { status: 403 },
      );
    }

    const [household, members, invitations] = await Promise.all([
      db.getHousehold(id),
      db.listMembers(id),
      role === "owner" ? db.listHouseholdInvitations(id) : Promise.resolve([]),
    ]);
    if (!household) {
      return NextResponse.json({ error: "Home not found." }, { status: 404 });
    }

    return NextResponse.json(
      { household, role, members, invitations },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("GET /api/homes/[id] failed:", err);
    return NextResponse.json(
      { error: "Could not load this home." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const { id } = await context.params;
    const db = getDb();
    const role = await db.getMemberRole(id, user.id);
    if (!role) {
      return NextResponse.json(
        { error: "You do not have access to this home." },
        { status: 403 },
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = updateHouseholdSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update." }, { status: 400 });
    }

    if (parsed.data.name && role !== "owner") {
      return NextResponse.json(
        { error: "Only an owner can rename the home." },
        { status: 403 },
      );
    }

    const household = await db.getHousehold(id);
    if (!household) {
      return NextResponse.json({ error: "Home not found." }, { status: 404 });
    }

    const next = { ...household };
    if (parsed.data.name) next.name = parsed.data.name;
    if (parsed.data.loadStarterPack && next.items.length === 0) {
      next.items = createStarterItems();
    }

    const saved = await db.saveHousehold(next);
    return NextResponse.json({ household: saved });
  } catch (err) {
    console.error("PATCH /api/homes/[id] failed:", err);
    return NextResponse.json(
      { error: "Could not update this home." },
      { status: 500 },
    );
  }
}
