import { NextResponse } from "next/server";
import { createStarterHouseholdData } from "@/lib/domain/stock";
import { createHouseholdSchema } from "@/lib/domain/validation";
import { generateSecureToken, getStore } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const rawBody = await request.json().catch(() => ({}));
    const parsed = createHouseholdSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid household setup details." },
        { status: 400 },
      );
    }

    const token = generateSecureToken();
    const household = createStarterHouseholdData(
      token,
      parsed.data.starterPack ?? true,
      parsed.data.name,
    );

    const saved = await getStore().create(household);
    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    console.error("POST /api/households failed:", err);
    return NextResponse.json(
      { error: "Could not create your home list right now." },
      { status: 500 },
    );
  }
}
