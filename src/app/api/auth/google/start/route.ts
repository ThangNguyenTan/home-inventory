import { NextResponse } from "next/server";
import { generateSessionToken } from "@/lib/auth/crypto";
import {
  buildGoogleAuthUrl,
  getAppOrigin,
  getGoogleCallbackUrl,
  getGoogleOAuthMode,
  getNeonAuthBaseUrl,
  isAllowedMobileRedirect,
  NeonDomainUntrustedError,
  startNeonGoogleOAuth,
} from "@/lib/auth/google";
import { getDb } from "@/lib/db";

const OAUTH_STATE_TTL_MS = 1000 * 60 * 10;

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const platformParam = reqUrl.searchParams.get("platform");
  const platform: "web" | "mobile" =
    platformParam === "mobile" ? "mobile" : "web";
  const rawRedirect = reqUrl.searchParams.get("redirectUri")?.trim() || null;
  const inviteCode = reqUrl.searchParams.get("inviteCode")?.trim() || null;

  if (platform === "mobile") {
    if (!rawRedirect || !isAllowedMobileRedirect(rawRedirect)) {
      return NextResponse.json(
        { error: "Invalid mobile redirect URI." },
        { status: 400 },
      );
    }
  }

  const origin = getAppOrigin(request);
  const errorRedirect = (reason: string) => {
    if (platform === "mobile" && rawRedirect) {
      return NextResponse.redirect(
        `${rawRedirect}?error=${encodeURIComponent(reason)}`,
      );
    }
    return NextResponse.redirect(
      `${origin}/?authError=${encodeURIComponent(reason)}`,
    );
  };

  try {
    const mode = getGoogleOAuthMode();
    if (!mode) {
      return errorRedirect("google_not_configured");
    }

    const state = generateSessionToken();
    await getDb().createOAuthState({
      state,
      platform,
      redirectUri: platform === "mobile" ? rawRedirect : null,
      inviteCode,
      expiresAt: new Date(Date.now() + OAUTH_STATE_TTL_MS).toISOString(),
    });

    const cookieOptions = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: origin.startsWith("https://"),
      path: "/api/auth/google",
      maxAge: 600,
    };

    if (mode === "direct") {
      const callbackUrl = getGoogleCallbackUrl(request);
      const googleUrl = buildGoogleAuthUrl({
        clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
        redirectUri: callbackUrl,
        state,
      });
      const response = NextResponse.redirect(googleUrl);
      response.cookies.set("hs_oauth_state", state, cookieOptions);
      return response;
    }

    const callbackUrl = `${getGoogleCallbackUrl(request)}?state=${encodeURIComponent(state)}`;
    const { url, challengeCookieHeader } = await startNeonGoogleOAuth({
      baseUrl: getNeonAuthBaseUrl()!,
      origin,
      callbackUrl,
    });

    const response = NextResponse.redirect(url);
    response.cookies.set("hs_oauth_state", state, cookieOptions);
    response.cookies.set(
      "hs_neon_challenge",
      Buffer.from(challengeCookieHeader, "utf8").toString("base64url"),
      cookieOptions,
    );
    return response;
  } catch (err) {
    if (err instanceof NeonDomainUntrustedError) {
      console.error("GET /api/auth/google/start untrusted domain:", err.message);
      return errorRedirect("neon_domain_untrusted");
    }
    console.error("GET /api/auth/google/start failed:", err);
    return errorRedirect("google_failed");
  }
}
