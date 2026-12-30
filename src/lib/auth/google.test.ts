import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalAppDatabase } from "@/lib/db/local-db";
import { createStarterHouseholdData } from "@/lib/domain/stock";
import { generateEntityId, hashPassword, hashToken, verifyPassword } from "./crypto";
import {
  exchangeNeonAuthVerifier,
  extractSetCookiePairs,
  findOrCreateGoogleUser,
  getGoogleOAuthMode,
  isAllowedMobileRedirect,
  NeonDomainUntrustedError,
  readCookieValue,
  startNeonGoogleOAuth,
} from "./google";

const tempDirs: string[] = [];

async function makeDb(): Promise<LocalAppDatabase> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "home-shelf-google-"));
  tempDirs.push(dir);
  return new LocalAppDatabase(dir);
}

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
  );
});

describe("Google OAuth helpers", () => {
  it("restricts mobile redirect URIs strictly to Home Shelf and Expo", () => {
    expect(isAllowedMobileRedirect("homeshelf://auth-callback")).toBe(true);
    expect(isAllowedMobileRedirect("exp://10.54.120.11:8081/--/auth-callback")).toBe(true);
    expect(isAllowedMobileRedirect("https://evil.example.com/auth-callback")).toBe(false);
    expect(isAllowedMobileRedirect("javascript:alert(1)")).toBe(false);
  });

  it("enforces single-use OAuth states and exchange codes", async () => {
    const db = await makeDb();
    await db.createOAuthState({
      state: "state-abc",
      platform: "mobile",
      redirectUri: "homeshelf://auth-callback",
      inviteCode: "ABCD-EFGH",
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    const consumed = await db.consumeOAuthState("state-abc");
    expect(consumed?.platform).toBe("mobile");
    expect(consumed?.inviteCode).toBe("ABCD-EFGH");
    expect(await db.consumeOAuthState("state-abc")).toBeNull();

    const codeHash = hashToken("exchange-123");
    await db.createOAuthExchangeCode({
      codeHash,
      userId: "usr-1",
      activeHouseholdId: "home-1",
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    expect((await db.consumeOAuthExchangeCode(codeHash))?.userId).toBe("usr-1");
    expect(await db.consumeOAuthExchangeCode(codeHash)).toBeNull();
  });

  it("creates, reuses, links existing accounts, and accepts invites", async () => {
    const db = await makeDb();

    const first = await findOrCreateGoogleUser(db, {
      sub: "google-sub-1",
      email: "alice@example.com",
      name: "Alice",
      picture: "https://example.com/a.png",
    });
    expect(first.activeHouseholdId).toBeTruthy();
    expect(verifyPassword("anything", first.user.passwordHash)).toBe(false);

    const second = await findOrCreateGoogleUser(db, {
      sub: "google-sub-1",
      email: "alice@example.com",
      name: "Alice",
      picture: null,
    });
    expect(second.user.id).toBe(first.user.id);
    expect(second.activeHouseholdId).toBe(first.activeHouseholdId);

    const existing = await db.createUser({
      id: generateEntityId("usr"),
      email: "bob@example.com",
      displayName: "Bob",
      passwordHash: hashPassword("secret123"),
    });
    const bobHome = createStarterHouseholdData("home-bob", true, "Bob Flat");
    await db.createHousehold(bobHome, existing.id);

    const linked = await findOrCreateGoogleUser(db, {
      sub: "google-sub-bob",
      email: "bob@example.com",
      name: "Bob G",
      picture: "https://example.com/b.png",
    });
    expect(linked.user.id).toBe(existing.id);
    expect(linked.activeHouseholdId).toBe("home-bob");

    const inv = await db.createInvitation({
      id: generateEntityId("inv"),
      householdId: "home-bob",
      code: "JOIN-2345",
      invitedEmail: "gf@example.com",
      role: "member",
      createdBy: existing.id,
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    expect(inv.code).toBe("JOIN-2345");

    const joined = await findOrCreateGoogleUser(
      db,
      {
        sub: "google-sub-gf",
        email: "gf@example.com",
        name: "Partner",
        picture: null,
      },
      "JOIN-2345",
    );
    expect(joined.activeHouseholdId).toBe("home-bob");
    expect(await db.getMemberRole("home-bob", joined.user.id)).toBe("member");
  });

  it("selects direct Google OAuth over Neon Auth and ignores provisioning placeholder", () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
    vi.stubEnv("NEON_AUTH_BASE_URL", "provisioning");
    expect(getGoogleOAuthMode()).toBeNull();

    vi.stubEnv(
      "NEON_AUTH_BASE_URL",
      "https://example.neonauth.aws.neon.tech/neondb/auth/",
    );
    expect(getGoogleOAuthMode()).toBe("neon");

    vi.stubEnv("GOOGLE_CLIENT_ID", "cid");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "csecret");
    expect(getGoogleOAuthMode()).toBe("direct");
  });

  it("extracts Set-Cookie pairs safely including Expires commas and reads Cookie header", () => {
    const headers = new Headers();
    headers.set(
      "set-cookie",
      "a=1; Expires=Wed, 30 Dec 2026 00:00:00 GMT; HttpOnly, b=2=3; Path=/; Secure",
    );
    expect(extractSetCookiePairs(headers)).toBe("a=1; b=2=3");

    expect(readCookieValue("foo=bar; hs_oauth_state=xyz123; a=1=2", "hs_oauth_state")).toBe(
      "xyz123",
    );
    expect(readCookieValue("a=1=2", "a")).toBe("1=2");
    expect(readCookieValue("foo=bar", "missing")).toBeNull();
    expect(readCookieValue(null, "foo")).toBeNull();
  });

  it("starts Neon Auth Google OAuth and throws NeonDomainUntrustedError on 403", async () => {
    const okHeaders = new Headers({
      "Content-Type": "application/json",
    });
    okHeaders.append(
      "set-cookie",
      "__Secure-neon-auth.session_challenge=abc.def; Max-Age=600; HttpOnly",
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            url: "https://example.neonauth.aws.neon.tech/neondb/auth/sign-in/social/init?token=123",
            redirect: false,
          }),
          { status: 200, headers: okHeaders },
        ),
      ),
    );

    const started = await startNeonGoogleOAuth({
      baseUrl: "https://example.neonauth.aws.neon.tech/neondb/auth",
      origin: "http://localhost:3000",
      callbackUrl: "http://localhost:3000/api/auth/google/callback?state=s1",
    });
    expect(started.url).toContain("/sign-in/social/init?token=123");
    expect(started.challengeCookieHeader).toContain(
      "__Secure-neon-auth.session_challenge=abc.def",
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(new Response("", { status: 403 })),
    );
    await expect(
      startNeonGoogleOAuth({
        baseUrl: "https://example.neonauth.aws.neon.tech/neondb/auth",
        origin: "https://home-shelf-psi.vercel.app",
        callbackUrl: "https://home-shelf-psi.vercel.app/api/auth/google/callback?state=s1",
      }),
    ).rejects.toBeInstanceOf(NeonDomainUntrustedError);
  });

  it("exchanges Neon Auth verifier for verified GoogleProfile and rejects unverified or failed responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            user: {
              id: "neon-u1",
              email: "Alice@Example.com",
              name: "Alice",
              image: "https://example.com/pic.png",
              emailVerified: true,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const profile = await exchangeNeonAuthVerifier({
      baseUrl: "https://example.neonauth.aws.neon.tech/neondb/auth",
      origin: "http://localhost:3000",
      verifier: "ver-123",
      challengeCookieHeader: "__Secure-neon-auth.session_challenge=abc.def",
    });
    expect(profile).toEqual({
      sub: "neon:neon-u1",
      email: "alice@example.com",
      name: "Alice",
      picture: "https://example.com/pic.png",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            user: {
              id: "neon-u2",
              email: "unverified@example.com",
              emailVerified: false,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );
    await expect(
      exchangeNeonAuthVerifier({
        baseUrl: "https://example.neonauth.aws.neon.tech/neondb/auth",
        origin: "http://localhost:3000",
        verifier: "ver-2",
        challengeCookieHeader: "c=1",
      }),
    ).rejects.toThrow(/verified email/i);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(new Response("", { status: 400 })),
    );
    await expect(
      exchangeNeonAuthVerifier({
        baseUrl: "https://example.neonauth.aws.neon.tech/neondb/auth",
        origin: "http://localhost:3000",
        verifier: "ver-3",
        challengeCookieHeader: "c=1",
      }),
    ).rejects.toThrow(/Could not verify Neon Auth/i);
  });
});
