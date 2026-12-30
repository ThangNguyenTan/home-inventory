import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    }
    const db = getDb();
    const [households, pendingInvites] = await Promise.all([
      db.listUserHouseholds(user.id),
      db.listPendingInvitesForEmail(user.email),
    ]);
    return NextResponse.json(
      { user, households, pendingInvites },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("GET /api/me failed:", err);
    return NextResponse.json(
      { error: "Could not load account." },
      { status: 500 },
    );
  }
}
