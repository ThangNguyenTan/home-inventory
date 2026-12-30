import { NextResponse } from "next/server";
import { generateEntityId } from "@/lib/auth/crypto";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { createStarterHouseholdData } from "@/lib/domain/stock";
import { createHouseholdSchema } from "@/lib/domain/validation";

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const rawBody = await request.json().catch(() => ({}));
    const parsed = createHouseholdSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid home name." },
        { status: 400 },
      );
    }

    const db = getDb();
    const homeId = generateEntityId("home");
    const household = createStarterHouseholdData(
      homeId,
      parsed.data.starterPack ?? true,
      parsed.data.name || "Our Home",
    );
    await db.createHousehold(household, user.id);
    const households = await db.listUserHouseholds(user.id);

    return NextResponse.json(
      { household, households, activeHouseholdId: homeId },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/homes failed:", err);
    return NextResponse.json(
      { error: "Could not create this home." },
      { status: 500 },
    );
  }
}
