import { NextResponse } from "next/server";
import { generateSessionToken, hashToken } from "@/lib/auth/crypto";
import {
  exchangeGoogleCode,
  exchangeNeonAuthVerifier,
  findOrCreateGoogleUser,
  getAppOrigin,
  getGoogleCallbackUrl,
  getGoogleOAuthMode,
  getNeonAuthBaseUrl,
  readCookieValue,
} from "@/lib/auth/google";
import { attachSessionCookie, issueSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

const EXCHANGE_CODE_TTL_MS = 1000 * 60;

function clearOAuthCookies(response: NextResponse): NextResponse {
  response.cookies.set("hs_neon_challenge", "", {
    path: "/api/auth/google",
    maxAge: 0,
  });
  response.cookies.set("hs_oauth_state", "", {
    path: "/api/auth/google",
    maxAge: 0,
  });
  return response;
}

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const origin = getAppOrigin(request);
  const cookieHeader = request.headers.get("cookie");

  const googleError = reqUrl.searchParams.get("error");
  const code = reqUrl.searchParams.get("code");
  const verifier = reqUrl.searchParams.get("neon_auth_session_verifier");
  const stateParam =
    reqUrl.searchParams.get("state") ||
    readCookieValue(cookieHeader, "hs_oauth_state");

  const mode = getGoogleOAuthMode();
  if (!mode) {
    return clearOAuthCookies(
      NextResponse.redirect(`${origin}/?authError=google_not_configured`),
    );
  }

  if (!stateParam) {
    return clearOAuthCookies(
      NextResponse.redirect(`${origin}/?authError=google_failed`),
    );
  }

  const db = getDb();
  const stateRecord = await db.consumeOAuthState(stateParam);
  if (!stateRecord) {
    return clearOAuthCookies(
      NextResponse.redirect(`${origin}/?authError=google_failed`),
    );
  }

  const failRedirect = (reason: string) => {
    if (stateRecord.platform === "mobile" && stateRecord.redirectUri) {
      return clearOAuthCookies(
        NextResponse.redirect(
          `${stateRecord.redirectUri}?error=${encodeURIComponent(reason)}`,
        ),
      );
    }
    return clearOAuthCookies(
      NextResponse.redirect(`${origin}/?authError=${encodeURIComponent(reason)}`),
    );
  };

  try {
    let profile;
    if (mode === "direct") {
      if (googleError || !code) {
        return failRedirect("google_cancelled");
      }
      profile = await exchangeGoogleCode({
        code,
        clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirectUri: getGoogleCallbackUrl(request),
      });
    } else {
      if (googleError || !verifier) {
        return failRedirect("google_cancelled");
      }
      const encodedChallenge = readCookieValue(cookieHeader, "hs_neon_challenge");
      const challengeCookieHeader = encodedChallenge
        ? Buffer.from(encodedChallenge, "base64url").toString("utf8")
        : "";
      if (!challengeCookieHeader) {
        return failRedirect("google_failed");
      }
      profile = await exchangeNeonAuthVerifier({
        baseUrl: getNeonAuthBaseUrl()!,
        origin,
        verifier,
        challengeCookieHeader,
      });
    }

    const { user, activeHouseholdId } = await findOrCreateGoogleUser(
      db,
      profile,
      stateRecord.inviteCode,
    );

    if (stateRecord.platform === "mobile" && stateRecord.redirectUri) {
      const exchangeCode = generateSessionToken();
      await db.createOAuthExchangeCode({
        codeHash: hashToken(exchangeCode),
        userId: user.id,
        activeHouseholdId,
        expiresAt: new Date(Date.now() + EXCHANGE_CODE_TTL_MS).toISOString(),
      });
      return clearOAuthCookies(
        NextResponse.redirect(
          `${stateRecord.redirectUri}?code=${encodeURIComponent(exchangeCode)}`,
        ),
      );
    }

    const sessionToken = await issueSession(user.id);
    const response = NextResponse.redirect(`${origin}/`);
    attachSessionCookie(response, sessionToken);
    return clearOAuthCookies(response);
  } catch (err) {
    console.error("GET /api/auth/google/callback failed:", err);
    return failRedirect("google_failed");
  }
}
