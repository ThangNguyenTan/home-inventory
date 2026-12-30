import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { countItemsToBuy } from "@/lib/domain/stock";
import type { HouseholdData } from "@/lib/domain/types";
import type {
  HouseholdMemberInfo,
  HouseholdSummary,
  InvitationInfo,
  MemberRole,
  UserPublic,
  UserRecord,
} from "@/lib/auth/types";
import type { AppDatabase } from "./types";

interface LocalSession {
  id: string;
  tokenHash: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

interface LocalMember {
  householdId: string;
  userId: string;
  role: MemberRole;
  joinedAt: string;
}

interface LocalState {
  users: Record<string, UserRecord>;
  sessions: Record<string, LocalSession>;
  households: Record<string, HouseholdData>;
  members: LocalMember[];
  invitations: Record<string, InvitationInfo>;
}

const EMPTY_STATE: LocalState = {
  users: {},
  sessions: {},
  households: {},
  members: [],
  invitations: {},
};

export class LocalAppDatabase implements AppDatabase {
  readonly kind = "local" as const;
  private readonly filePath: string;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(dataDir?: string) {
    const resolvedDir =
      dataDir ||
      process.env.HOME_SHELF_DATA_DIR ||
      (process.env.VERCEL === "1"
        ? path.join(os.tmpdir(), "home-shelf-data")
        : path.join(process.cwd(), ".data"));
    this.filePath = path.join(resolvedDir, "homeshelf-auth.json");
  }

  private async readState(): Promise<LocalState> {
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<LocalState>;
      return {
        users: parsed.users ?? {},
        sessions: parsed.sessions ?? {},
        households: parsed.households ?? {},
        members: Array.isArray(parsed.members) ? parsed.members : [],
        invitations: parsed.invitations ?? {},
      };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        return structuredClone(EMPTY_STATE);
      }
      throw err;
    }
  }

  private async writeState(state: LocalState): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    const temp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(temp, JSON.stringify(state, null, 2), "utf8");
    await fs.rename(temp, this.filePath);
  }

  private withLock<T>(op: () => Promise<T>): Promise<T> {
    const next = this.writeChain.then(op, op);
    this.writeChain = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  async ping(): Promise<void> {
    await this.readState();
  }

  async createUser(input: {
    id: string;
    email: string;
    displayName: string;
    passwordHash: string;
  }): Promise<UserRecord> {
    return this.withLock(async () => {
      const state = await this.readState();
      const record: UserRecord = {
        ...input,
        createdAt: new Date().toISOString(),
      };
      state.users[record.id] = record;
      await this.writeState(state);
      return structuredClone(record);
    });
  }

  async getUserByEmail(email: string): Promise<UserRecord | null> {
    const state = await this.readState();
    const found = Object.values(state.users).find((u) => u.email === email);
    return found ? structuredClone(found) : null;
  }

  async getUserById(userId: string): Promise<UserRecord | null> {
    const state = await this.readState();
    const found = state.users[userId];
    return found ? structuredClone(found) : null;
  }

  async createSession(input: {
    id: string;
    tokenHash: string;
    userId: string;
    expiresAt: string;
  }): Promise<void> {
    await this.withLock(async () => {
      const state = await this.readState();
      state.sessions[input.tokenHash] = {
        ...input,
        createdAt: new Date().toISOString(),
      };
      await this.writeState(state);
    });
  }

  async getUserBySessionHash(tokenHash: string): Promise<UserPublic | null> {
    const state = await this.readState();
    const session = state.sessions[tokenHash];
    if (!session) return null;
    if (Date.parse(session.expiresAt) <= Date.now()) return null;
    const user = state.users[session.userId];
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt,
    };
  }

  async deleteSessionByHash(tokenHash: string): Promise<void> {
    await this.withLock(async () => {
      const state = await this.readState();
      delete state.sessions[tokenHash];
      await this.writeState(state);
    });
  }

  async createHousehold(
    data: HouseholdData,
    ownerUserId: string,
  ): Promise<HouseholdData> {
    return this.withLock(async () => {
      const state = await this.readState();
      state.households[data.token] = structuredClone(data);
      const exists = state.members.some(
        (m) => m.householdId === data.token && m.userId === ownerUserId,
      );
      if (!exists) {
        state.members.push({
          householdId: data.token,
          userId: ownerUserId,
          role: "owner",
          joinedAt: new Date().toISOString(),
        });
      }
      await this.writeState(state);
      return structuredClone(data);
    });
  }

  async getHousehold(householdId: string): Promise<HouseholdData | null> {
    const state = await this.readState();
    const h = state.households[householdId];
    return h ? structuredClone(h) : null;
  }

  async saveHousehold(data: HouseholdData): Promise<HouseholdData> {
    return this.withLock(async () => {
      const state = await this.readState();
      const updated: HouseholdData = {
        ...data,
        updatedAt: new Date().toISOString(),
      };
      state.households[data.token] = structuredClone(updated);
      await this.writeState(state);
      return structuredClone(updated);
    });
  }

  async listUserHouseholds(userId: string): Promise<HouseholdSummary[]> {
    const state = await this.readState();
    return state.members
      .filter((m) => m.userId === userId && state.households[m.householdId])
      .map((m) => {
        const h = state.households[m.householdId];
        const memberCount = state.members.filter(
          (x) => x.householdId === h.token,
        ).length;
        return {
          id: h.token,
          name: h.name,
          role: m.role,
          memberCount,
          toBuyCount: countItemsToBuy(h.items),
          updatedAt: h.updatedAt,
        };
      })
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }

  async getMemberRole(
    householdId: string,
    userId: string,
  ): Promise<MemberRole | null> {
    const state = await this.readState();
    return (
      state.members.find(
        (m) => m.householdId === householdId && m.userId === userId,
      )?.role ?? null
    );
  }

  async listMembers(householdId: string): Promise<HouseholdMemberInfo[]> {
    const state = await this.readState();
    return state.members
      .filter((m) => m.householdId === householdId && state.users[m.userId])
      .map((m) => {
        const u = state.users[m.userId];
        return {
          userId: u.id,
          email: u.email,
          displayName: u.displayName,
          role: m.role,
          joinedAt: m.joinedAt,
        };
      })
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === "owner" ? -1 : 1;
        return Date.parse(a.joinedAt) - Date.parse(b.joinedAt);
      });
  }

  async addMember(
    householdId: string,
    userId: string,
    role: MemberRole,
  ): Promise<void> {
    await this.withLock(async () => {
      const state = await this.readState();
      const exists = state.members.some(
        (m) => m.householdId === householdId && m.userId === userId,
      );
      if (!exists) {
        state.members.push({
          householdId,
          userId,
          role,
          joinedAt: new Date().toISOString(),
        });
        await this.writeState(state);
      }
    });
  }

  async updateMemberRole(
    householdId: string,
    userId: string,
    role: MemberRole,
  ): Promise<void> {
    await this.withLock(async () => {
      const state = await this.readState();
      const member = state.members.find(
        (m) => m.householdId === householdId && m.userId === userId,
      );
      if (member) {
        member.role = role;
        await this.writeState(state);
      }
    });
  }

  async removeMember(householdId: string, userId: string): Promise<void> {
    await this.withLock(async () => {
      const state = await this.readState();
      state.members = state.members.filter(
        (m) => !(m.householdId === householdId && m.userId === userId),
      );
      await this.writeState(state);
    });
  }

  async createInvitation(input: {
    id: string;
    householdId: string;
    code: string;
    invitedEmail: string | null;
    role: MemberRole;
    createdBy: string;
    expiresAt: string;
  }): Promise<InvitationInfo> {
    return this.withLock(async () => {
      const state = await this.readState();
      const record: InvitationInfo = {
        ...input,
        acceptedBy: null,
        revokedAt: null,
        createdAt: new Date().toISOString(),
      };
      state.invitations[record.id] = record;
      await this.writeState(state);
      return structuredClone(record);
    });
  }

  async getInvitationByCode(code: string): Promise<InvitationInfo | null> {
    const state = await this.readState();
    const inv = Object.values(state.invitations).find((i) => i.code === code);
    if (!inv) return null;
    const h = state.households[inv.householdId];
    const creator = state.users[inv.createdBy];
    return {
      ...structuredClone(inv),
      householdName: h?.name,
      createdByName: creator?.displayName,
    };
  }

  async listHouseholdInvitations(householdId: string): Promise<InvitationInfo[]> {
    const state = await this.readState();
    const now = Date.now();
    return Object.values(state.invitations)
      .filter(
        (i) =>
          i.householdId === householdId &&
          !i.revokedAt &&
          !i.acceptedBy &&
          Date.parse(i.expiresAt) > now,
      )
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((i) => structuredClone(i));
  }

  async listPendingInvitesForEmail(email: string): Promise<InvitationInfo[]> {
    const state = await this.readState();
    const now = Date.now();
    return Object.values(state.invitations)
      .filter(
        (i) =>
          i.invitedEmail === email &&
          !i.revokedAt &&
          !i.acceptedBy &&
          Date.parse(i.expiresAt) > now,
      )
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((i) => ({
        ...structuredClone(i),
        householdName: state.households[i.householdId]?.name,
        createdByName: state.users[i.createdBy]?.displayName,
      }));
  }

  async acceptInvitation(
    inviteId: string,
    householdId: string,
    userId: string,
    role: MemberRole,
  ): Promise<void> {
    await this.withLock(async () => {
      const state = await this.readState();
      const inv = state.invitations[inviteId];
      if (!inv) return;
      inv.acceptedBy = userId;
      const exists = state.members.some(
        (m) => m.householdId === householdId && m.userId === userId,
      );
      if (!exists) {
        state.members.push({
          householdId,
          userId,
          role,
          joinedAt: new Date().toISOString(),
        });
      }
      await this.writeState(state);
    });
  }

  async revokeInvitation(householdId: string, inviteId: string): Promise<boolean> {
    return this.withLock(async () => {
      const state = await this.readState();
      const inv = state.invitations[inviteId];
      if (!inv || inv.householdId !== householdId || inv.revokedAt) {
        return false;
      }
      inv.revokedAt = new Date().toISOString();
      await this.writeState(state);
      return true;
    });
  }
}
