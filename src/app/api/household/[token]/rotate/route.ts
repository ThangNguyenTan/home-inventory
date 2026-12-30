import { NextResponse } from "next/server";
import { isValidToken } from "@/lib/domain/validation";
import { generateSecureToken, getStore } from "@/lib/storage";

type RouteContext = { params: Promise<{ token: string }> };

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { token } = await context.params;
    if (!isValidToken(token)) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    const newToken = generateSecureToken();
    const rotated = await getStore().rotateToken(token, newToken);
    if (!rotated) {
      return NextResponse.json({ error: "Link not found." }, { status: 404 });
    }

    return NextResponse.json({
      oldToken: token,
      token: newToken,
      household: rotated,
    });
  } catch (err) {
    console.error("POST /api/household/[token]/rotate failed:", err);
    return NextResponse.json(
      { error: "Could not reset the private link." },
      { status: 500 },
    );
  }
}
