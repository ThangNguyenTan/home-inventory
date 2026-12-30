import { NextResponse } from "next/server";
import { generateSessionToken, hashToken } from "@/lib/auth/crypto";
import {
  exchangeGoogleCode,
  findOrCreateGoogleUser,
  getGoogleCallbackUrl,
  isGoogleOAuthConfigured,
} from "@/lib/auth/google";
import { attachSessionCookie, issueSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

const EXCHANGE_CODE_TTL_MS = 1000 * 60;

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const origin = process.env.APP_URL?.trim().replace(/\/+$/, "") || reqUrl.origin;

  const googleError = reqUrl.searchParams.get("error");
  const code = reqUrl.searchParams.get("code");
  const stateParam = reqUrl.searchParams.get("state");

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/?authError=google_not_configured`);
  }

  if (!stateParam) {
    return NextResponse.redirect(`${origin}/?authError=google_failed`);
  }

  const db = getDb();
  const stateRecord = await db.consumeOAuthState(stateParam);
  if (!stateRecord) {
    return NextResponse.redirect(`${origin}/?authError=google_failed`);
  }

  const failRedirect = (reason: string) => {
    if (stateRecord.platform === "mobile" && stateRecord.redirectUri) {
      return NextResponse.redirect(
        `${stateRecord.redirectUri}?error=${encodeURIComponent(reason)}`,
      );
    }
    return NextResponse.redirect(`${origin}/?authError=${encodeURIComponent(reason)}`);
  };

  if (googleError || !code) {
    return failRedirect("google_cancelled");
  }

  try {
    const profile = await exchangeGoogleCode({
      code,
      clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirectUri: getGoogleCallbackUrl(request),
    });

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
      return NextResponse.redirect(
        `${stateRecord.redirectUri}?code=${encodeURIComponent(exchangeCode)}`,
      );
    }

    const sessionToken = await issueSession(user.id);
    const response = NextResponse.redirect(`${origin}/`);
    attachSessionCookie(response, sessionToken);
    return response;
  } catch (err) {
    console.error("GET /api/auth/google/callback failed:", err);
    return failRedirect("google_failed");
  }
}
