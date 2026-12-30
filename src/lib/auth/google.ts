import { createStarterHouseholdData } from "@/lib/domain/stock";
import type { AppDatabase } from "@/lib/db/types";
import {
  generateEntityId,
  normalizeEmail,
  normalizeInviteCode,
} from "./crypto";
import type { UserRecord } from "./types";

export interface GoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

export function getGoogleCallbackUrl(request: Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, "");
  const origin = configured || new URL(request.url).origin;
  return `${origin}/api/auth/google/callback`;
}

export function isAllowedMobileRedirect(uri: string): boolean {
  const trimmed = uri.trim();
  if (trimmed === "homeshelf://auth-callback") {
    return true;
  }
  return /^exp:\/\/[0-9a-zA-Z.:-]+\/--\/auth-callback$/.test(trimmed);
}

export function buildGoogleAuthUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
}): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("prompt", "select_account");
  url.searchParams.set("state", params.state);
  return url.toString();
}

export async function exchangeGoogleCode(params: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<GoogleProfile> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: params.code,
      client_id: params.clientId,
      client_secret: params.clientSecret,
      redirect_uri: params.redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    throw new Error("Could not verify Google sign-in code.");
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    throw new Error("Missing Google access token.");
  }

  const profileRes = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    },
  );
  if (!profileRes.ok) {
    throw new Error("Could not load Google profile.");
  }
  const raw = (await profileRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };
  if (!raw.sub || !raw.email || raw.email_verified !== true) {
    throw new Error("Google account must have a verified email.");
  }
  return {
    sub: raw.sub,
    email: normalizeEmail(raw.email),
    name: raw.name?.trim() || raw.email.split("@")[0] || "Home Member",
    picture: raw.picture ?? null,
  };
}

export async function findOrCreateGoogleUser(
  db: AppDatabase,
  profile: GoogleProfile,
  inviteCode?: string | null,
): Promise<{ user: UserRecord; activeHouseholdId: string | null }> {
  const email = normalizeEmail(profile.email);
  let user = await db.getUserByGoogleSub(profile.sub);
  if (!user) {
    const byEmail = await db.getUserByEmail(email);
    if (byEmail) {
      user = await db.linkGoogleAccount(byEmail.id, profile.sub, profile.picture);
    } else {
      user = await db.createUser({
        id: generateEntityId("usr"),
        email,
        displayName: profile.name,
        passwordHash: "oauth:google",
        googleSub: profile.sub,
        avatarUrl: profile.picture,
      });
    }
  }

  let activeHouseholdId: string | null = null;
  if (inviteCode && inviteCode.trim()) {
    const normalized = normalizeInviteCode(inviteCode);
    const invite = await db.getInvitationByCode(normalized);
    if (
      invite &&
      !invite.revokedAt &&
      !invite.acceptedBy &&
      Date.parse(invite.expiresAt) > Date.now() &&
      (!invite.invitedEmail || invite.invitedEmail === email)
    ) {
      await db.acceptInvitation(
        invite.id,
        invite.householdId,
        user.id,
        invite.role,
      );
      activeHouseholdId = invite.householdId;
    }
  }

  const existingHomes = await db.listUserHouseholds(user.id);
  if (!activeHouseholdId && existingHomes.length > 0) {
    activeHouseholdId = existingHomes[0].id;
  }

  if (!activeHouseholdId) {
    const homeId = generateEntityId("home");
    const starter = createStarterHouseholdData(homeId, true, "Our Home");
    await db.createHousehold(starter, user.id);
    activeHouseholdId = homeId;
  }

  return { user, activeHouseholdId };
}
