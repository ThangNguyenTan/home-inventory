import { NextResponse } from "next/server";
import { generateSessionToken } from "@/lib/auth/crypto";
import {
  buildGoogleAuthUrl,
  getGoogleCallbackUrl,
  isAllowedMobileRedirect,
  isGoogleOAuthConfigured,
} from "@/lib/auth/google";
import { getDb } from "@/lib/db";

const OAUTH_STATE_TTL_MS = 1000 * 60 * 10;

export async function GET(request: Request) {
  try {
    const reqUrl = new URL(request.url);
    const platformParam = reqUrl.searchParams.get("platform");
    const platform: "web" | "mobile" =
      platformParam === "mobile" ? "mobile" : "web";
    const rawRedirect = reqUrl.searchParams.get("redirectUri")?.trim() || null;
    const inviteCode = reqUrl.searchParams.get("inviteCode")?.trim() || null;

    if (!isGoogleOAuthConfigured()) {
      if (platform === "mobile") {
        return NextResponse.json(
          {
            error:
              "Google sign-in is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel.",
          },
          { status: 503 },
        );
      }
      return NextResponse.redirect(
        new URL("/?authError=google_not_configured", reqUrl.origin),
      );
    }

    if (platform === "mobile") {
      if (!rawRedirect || !isAllowedMobileRedirect(rawRedirect)) {
        return NextResponse.json(
          { error: "Invalid mobile redirect URI." },
          { status: 400 },
        );
      }
    }

    const state = generateSessionToken();
    await getDb().createOAuthState({
      state,
      platform,
      redirectUri: platform === "mobile" ? rawRedirect : null,
      inviteCode,
      expiresAt: new Date(Date.now() + OAUTH_STATE_TTL_MS).toISOString(),
    });

    const callbackUrl = getGoogleCallbackUrl(request);
    const googleUrl = buildGoogleAuthUrl({
      clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
      redirectUri: callbackUrl,
      state,
    });

    return NextResponse.redirect(googleUrl);
  } catch (err) {
    console.error("GET /api/auth/google/start failed:", err);
    return NextResponse.redirect(
      new URL("/?authError=google_failed", new URL(request.url).origin),
    );
  }
}
