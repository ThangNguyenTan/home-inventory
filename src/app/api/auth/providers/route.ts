import { NextResponse } from "next/server";
import { getGoogleOAuthMode, isGoogleOAuthConfigured } from "@/lib/auth/google";

export async function GET() {
  return NextResponse.json(
    { google: isGoogleOAuthConfigured(), mode: getGoogleOAuthMode() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
