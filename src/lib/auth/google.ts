import { createStarterHouseholdData } from "@/lib/domain/stock";
import type { AppDatabase } from "@/lib/db/types";
import {
  generateEntityId,
  normalizeEmail,
  normalizeInviteCode,
} from "./crypto";
import type { UserRecord } from "./types";

export type GoogleOAuthMode = "direct" | "neon";

export interface GoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}

export class NeonDomainUntrustedError extends Error {
  readonly code = "neon_domain_untrusted";

  constructor(origin: string) {
    super(`Neon Auth does not trust origin ${origin} yet.`);
    this.name = "NeonDomainUntrustedError";
  }
}

export function getNeonAuthBaseUrl(): string | null {
  const raw = process.env.NEON_AUTH_BASE_URL?.trim();
  if (!raw || !raw.startsWith("https://")) {
    return null;
  }
  return raw.replace(/\/+$/, "");
}

export function getGoogleOAuthMode(): GoogleOAuthMode | null {
  if (
    process.env.GOOGLE_CLIENT_ID?.trim() &&
    process.env.GOOGLE_CLIENT_SECRET?.trim()
  ) {
    return "direct";
  }
  if (getNeonAuthBaseUrl()) {
    return "neon";
  }
  return null;
}

export function isGoogleOAuthConfigured(): boolean {
  return getGoogleOAuthMode() !== null;
}

export function getAppOrigin(request: Request): string {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, "");
  if (configured) {
    return configured;
  }
  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost) {
    const proto = (request.headers.get("x-forwarded-proto") || "https")
      .split(",")[0]
      .trim();
    const host = forwardedHost.split(",")[0].trim();
    if (host) {
      return `${proto}://${host}`;
    }
  }
  return new URL(request.url).origin;
}

export function getGoogleCallbackUrl(request: Request): string {
  return `${getAppOrigin(request)}/api/auth/google/callback`;
}

export function isAllowedMobileRedirect(uri: string): boolean {
  const trimmed = uri.trim();
  if (trimmed === "homeshelf://auth-callback") {
    return true;
  }
  return /^exp:\/\/[0-9a-zA-Z.:-]+\/--\/auth-callback$/.test(trimmed);
}

export function extractSetCookiePairs(headers: Headers): string {
  const rawEntries: string[] = [];
  if (typeof headers.getSetCookie === "function") {
    rawEntries.push(...headers.getSetCookie());
  }
  if (rawEntries.length === 0) {
    const combined = headers.get("set-cookie");
    if (combined) {
      rawEntries.push(combined);
    }
  }

  const seen = new Set<string>();
  const pairs: string[] = [];
  for (const raw of rawEntries) {
    for (const entry of raw.split(/,\s*(?=[^;,\s]+=)/)) {
      const pair = entry.split(";")[0]?.trim();
      if (!pair || !pair.includes("=") || seen.has(pair)) {
        continue;
      }
      seen.add(pair);
      pairs.push(pair);
    }
  }
  return pairs.join("; ");
}

export function readCookieValue(
  cookieHeader: string | null,
  name: string,
): string | null {
  if (!cookieHeader) {
    return null;
  }
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const key = trimmed.slice(0, eqIndex).trim();
    if (key === name) {
      return trimmed.slice(eqIndex + 1);
    }
  }
  return null;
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

export async function startNeonGoogleOAuth(params: {
  baseUrl: string;
  origin: string;
  callbackUrl: string;
}): Promise<{ url: string; challengeCookieHeader: string }> {
  const res = await fetch(`${params.baseUrl}/sign-in/social`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: params.origin,
    },
    body: JSON.stringify({
      provider: "google",
      callbackURL: params.callbackUrl,
      disableRedirect: true,
    }),
  });

  if (res.status === 403) {
    throw new NeonDomainUntrustedError(params.origin);
  }
  if (!res.ok) {
    throw new Error("Could not start Google sign-in via Neon Auth.");
  }

  const data = (await res.json().catch(() => null)) as { url?: unknown } | null;
  const url = typeof data?.url === "string" ? data.url.trim() : "";
  if (!url.startsWith("https://")) {
    throw new Error("Missing Google sign-in redirect URL from Neon Auth.");
  }

  const challengeCookieHeader = extractSetCookiePairs(res.headers);
  if (!challengeCookieHeader) {
    throw new Error("Missing Neon Auth challenge cookie.");
  }

  return { url, challengeCookieHeader };
}

export async function exchangeNeonAuthVerifier(params: {
  baseUrl: string;
  origin: string;
  verifier: string;
  challengeCookieHeader: string;
}): Promise<GoogleProfile> {
  const sessionUrl = `${params.baseUrl}/get-session?neon_auth_session_verifier=${encodeURIComponent(params.verifier)}`;
  const res = await fetch(sessionUrl, {
    method: "GET",
    headers: {
      Origin: params.origin,
      Cookie: params.challengeCookieHeader,
      "X-Force-Fetch": "true",
    },
  });

  if (!res.ok) {
    throw new Error("Could not verify Neon Auth Google sign-in.");
  }

  const body = (await res.json().catch(() => null)) as {
    user?: {
      id?: string;
      email?: string;
      name?: string;
      image?: string | null;
      emailVerified?: boolean;
    };
  } | null;

  const user = body?.user;
  if (!user?.id || !user.email || user.emailVerified !== true) {
    throw new Error("Google account must have a verified email.");
  }

  const picture =
    typeof user.image === "string" && user.image.trim()
      ? user.image.trim()
      : null;

  return {
    sub: `neon:${user.id}`,
    email: normalizeEmail(user.email),
    name: user.name?.trim() || user.email.split("@")[0] || "Home Member",
    picture,
  };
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
