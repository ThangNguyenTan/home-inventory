import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LocalAppDatabase } from "@/lib/db/local-db";
import { createStarterHouseholdData } from "@/lib/domain/stock";
import { generateEntityId, hashPassword, hashToken, verifyPassword } from "./crypto";
import { findOrCreateGoogleUser, isAllowedMobileRedirect } from "./google";

const tempDirs: string[] = [];

async function makeDb(): Promise<LocalAppDatabase> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "home-shelf-google-"));
  tempDirs.push(dir);
  return new LocalAppDatabase(dir);
}

afterEach(async () => {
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
});
