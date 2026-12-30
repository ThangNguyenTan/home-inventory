import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LocalAppDatabase } from "@/lib/db/local-db";
import { createStarterHouseholdData } from "@/lib/domain/stock";
import {
  generateEntityId,
  generateInviteCode,
  generateSessionToken,
  hashPassword,
  hashToken,
  normalizeInviteCode,
  verifyPassword,
} from "./crypto";

const tempDirs: string[] = [];

async function makeDb(): Promise<LocalAppDatabase> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "home-shelf-auth-"));
  tempDirs.push(dir);
  return new LocalAppDatabase(dir);
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
  );
});

describe("auth crypto helpers", () => {
  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("secret123");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("secret123", hash)).toBe(true);
    expect(verifyPassword("wrong", hash)).toBe(false);
  });

  it("generates readable normalized invite codes", () => {
    const code = generateInviteCode();
    expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(normalizeInviteCode(code.toLowerCase().replace("-", ""))).toBe(code);
  });

  it("hashes session tokens deterministically", () => {
    const token = generateSessionToken();
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).not.toBe(token);
  });
});

describe("LocalAppDatabase auth, RBAC, and invitations", () => {
  it("supports users, sessions, households, invites, and role changes", async () => {
    const db = await makeDb();
    const owner = await db.createUser({
      id: generateEntityId("usr"),
      email: "owner@example.com",
      displayName: "Alex",
      passwordHash: hashPassword("pass1234"),
    });
    const partner = await db.createUser({
      id: generateEntityId("usr"),
      email: "partner@example.com",
      displayName: "Sam",
      passwordHash: hashPassword("pass5678"),
    });

    const tokenHash = hashToken(generateSessionToken());
    await db.createSession({
      id: generateEntityId("sess"),
      tokenHash,
      userId: owner.id,
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    expect((await db.getUserBySessionHash(tokenHash))?.email).toBe(
      "owner@example.com",
    );
    await db.deleteSessionByHash(tokenHash);
    expect(await db.getUserBySessionHash(tokenHash)).toBeNull();

    const home = createStarterHouseholdData("home-test-1", true, "Our Flat");
    await db.createHousehold(home, owner.id);
    expect(await db.getMemberRole(home.token, owner.id)).toBe("owner");
    expect(await db.getMemberRole(home.token, partner.id)).toBeNull();

    const invite = await db.createInvitation({
      id: generateEntityId("inv"),
      householdId: home.token,
      code: "ABCD-EFGH",
      invitedEmail: "partner@example.com",
      role: "member",
      createdBy: owner.id,
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    const pending = await db.listPendingInvitesForEmail("partner@example.com");
    expect(pending.length).toBe(1);
    expect(pending[0]?.householdName).toBe("Our Flat");

    await db.acceptInvitation(invite.id, home.token, partner.id, "member");
    expect(await db.getMemberRole(home.token, partner.id)).toBe("member");
    expect(
      (await db.listPendingInvitesForEmail("partner@example.com")).length,
    ).toBe(0);

    const members = await db.listMembers(home.token);
    expect(members.map((m) => m.role)).toEqual(["owner", "member"]);

    await db.updateMemberRole(home.token, partner.id, "owner");
    expect(await db.getMemberRole(home.token, partner.id)).toBe("owner");

    await db.removeMember(home.token, partner.id);
    expect(await db.getMemberRole(home.token, partner.id)).toBeNull();

    const secondInvite = await db.createInvitation({
      id: generateEntityId("inv"),
      householdId: home.token,
      code: "WXYZ-2345",
      invitedEmail: null,
      role: "member",
      createdBy: owner.id,
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });
    expect(await db.revokeInvitation(home.token, secondInvite.id)).toBe(true);
    expect((await db.listHouseholdInvitations(home.token)).length).toBe(0);
  });
});
