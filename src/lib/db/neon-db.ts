import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { countItemsToBuy } from "@/lib/domain/stock";
import type { HouseholdData } from "@/lib/domain/types";
import type {
  HouseholdMemberInfo,
  HouseholdSummary,
  InvitationInfo,
  MemberRole,
  OAuthExchangeRecord,
  OAuthStateRecord,
  UserPublic,
  UserRecord,
} from "@/lib/auth/types";
import type { AppDatabase } from "./types";

const SCHEMA_STATEMENTS = [
  `create table if not exists public.users (
    id text primary key,
    email text unique not null,
    display_name text not null,
    password_hash text not null,
    google_sub text unique,
    avatar_url text,
    created_at timestamptz not null default now()
  )`,
  `alter table public.users add column if not exists google_sub text unique`,
  `alter table public.users add column if not exists avatar_url text`,
  `create table if not exists public.oauth_states (
    state text primary key,
    platform text not null,
    redirect_uri text,
    invite_code text,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists public.oauth_exchange_codes (
    code_hash text primary key,
    user_id text not null references public.users(id) on delete cascade,
    active_household_id text,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists public.sessions (
    id text primary key,
    token_hash text unique not null,
    user_id text not null references public.users(id) on delete cascade,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists idx_sessions_token_hash on public.sessions(token_hash)`,
  `create table if not exists public.households_v2 (
    id text primary key,
    name text not null,
    data jsonb not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists public.household_members (
    household_id text not null references public.households_v2(id) on delete cascade,
    user_id text not null references public.users(id) on delete cascade,
    role text not null check (role in ('owner', 'member')),
    joined_at timestamptz not null default now(),
    primary key (household_id, user_id)
  )`,
  `create index if not exists idx_household_members_user on public.household_members(user_id)`,
  `create table if not exists public.household_invitations (
    id text primary key,
    household_id text not null references public.households_v2(id) on delete cascade,
    code text unique not null,
    invited_email text,
    role text not null check (role in ('owner', 'member')),
    created_by text not null references public.users(id) on delete cascade,
    accepted_by text references public.users(id) on delete set null,
    expires_at timestamptz not null,
    revoked_at timestamptz,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists idx_invitations_code on public.household_invitations(code)`,
  `create index if not exists idx_invitations_email on public.household_invitations(invited_email)`,
];

function asIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value ?? new Date().toISOString());
}

export class NeonAppDatabase implements AppDatabase {
  readonly kind = "neon" as const;
  private readonly sql: NeonQueryFunction<false, false>;
  private schemaPromise: Promise<void> | null = null;

  constructor(databaseUrl: string) {
    this.sql = neon(databaseUrl);
  }

  private async ensureSchema(): Promise<void> {
    if (!this.schemaPromise) {
      this.schemaPromise = (async () => {
        for (const stmt of SCHEMA_STATEMENTS) {
          await this.sql.query(stmt);
        }
      })().catch((err) => {
        this.schemaPromise = null;
        throw err;
      });
    }
    await this.schemaPromise;
  }

  async ping(): Promise<void> {
    await this.ensureSchema();
    await this.sql`select 1 as ok`;
  }

  async createUser(input: {
    id: string;
    email: string;
    displayName: string;
    passwordHash: string;
    googleSub?: string | null;
    avatarUrl?: string | null;
  }): Promise<UserRecord> {
    await this.ensureSchema();
    const rows = await this.sql`
      insert into public.users (id, email, display_name, password_hash, google_sub, avatar_url)
      values (
        ${input.id},
        ${input.email},
        ${input.displayName},
        ${input.passwordHash},
        ${input.googleSub ?? null},
        ${input.avatarUrl ?? null}
      )
      returning id, email, display_name, password_hash, google_sub, avatar_url, created_at
    `;
    const row = rows[0];
    return {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      passwordHash: String(row.password_hash),
      googleSub: row.google_sub ? String(row.google_sub) : null,
      avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
      createdAt: asIso(row.created_at),
    };
  }

  async getUserByEmail(email: string): Promise<UserRecord | null> {
    await this.ensureSchema();
    const rows = await this.sql`
      select id, email, display_name, password_hash, google_sub, avatar_url, created_at
      from public.users
      where email = ${email}
      limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      passwordHash: String(row.password_hash),
      googleSub: row.google_sub ? String(row.google_sub) : null,
      avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
      createdAt: asIso(row.created_at),
    };
  }

  async getUserById(userId: string): Promise<UserRecord | null> {
    await this.ensureSchema();
    const rows = await this.sql`
      select id, email, display_name, password_hash, google_sub, avatar_url, created_at
      from public.users
      where id = ${userId}
      limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      passwordHash: String(row.password_hash),
      googleSub: row.google_sub ? String(row.google_sub) : null,
      avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
      createdAt: asIso(row.created_at),
    };
  }

  async getUserByGoogleSub(googleSub: string): Promise<UserRecord | null> {
    await this.ensureSchema();
    const rows = await this.sql`
      select id, email, display_name, password_hash, google_sub, avatar_url, created_at
      from public.users
      where google_sub = ${googleSub}
      limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      passwordHash: String(row.password_hash),
      googleSub: row.google_sub ? String(row.google_sub) : null,
      avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
      createdAt: asIso(row.created_at),
    };
  }

  async linkGoogleAccount(
    userId: string,
    googleSub: string,
    avatarUrl: string | null,
  ): Promise<UserRecord> {
    await this.ensureSchema();
    const rows = await this.sql`
      update public.users
      set google_sub = ${googleSub},
          avatar_url = coalesce(${avatarUrl}, avatar_url)
      where id = ${userId}
      returning id, email, display_name, password_hash, google_sub, avatar_url, created_at
    `;
    const row = rows[0];
    return {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      passwordHash: String(row.password_hash),
      googleSub: row.google_sub ? String(row.google_sub) : null,
      avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
      createdAt: asIso(row.created_at),
    };
  }

  async createOAuthState(input: {
    state: string;
    platform: "web" | "mobile";
    redirectUri: string | null;
    inviteCode: string | null;
    expiresAt: string;
  }): Promise<void> {
    await this.ensureSchema();
    await this.sql`
      insert into public.oauth_states (state, platform, redirect_uri, invite_code, expires_at)
      values (${input.state}, ${input.platform}, ${input.redirectUri}, ${input.inviteCode}, ${input.expiresAt})
    `;
  }

  async consumeOAuthState(state: string): Promise<OAuthStateRecord | null> {
    await this.ensureSchema();
    const rows = await this.sql`
      delete from public.oauth_states
      where state = ${state}
      returning platform, redirect_uri, invite_code, expires_at
    `;
    const row = rows[0];
    if (!row) return null;
    if (Date.parse(asIso(row.expires_at)) <= Date.now()) return null;
    return {
      platform: row.platform === "mobile" ? "mobile" : "web",
      redirectUri: row.redirect_uri ? String(row.redirect_uri) : null,
      inviteCode: row.invite_code ? String(row.invite_code) : null,
    };
  }

  async createOAuthExchangeCode(input: {
    codeHash: string;
    userId: string;
    activeHouseholdId: string | null;
    expiresAt: string;
  }): Promise<void> {
    await this.ensureSchema();
    await this.sql`
      insert into public.oauth_exchange_codes (code_hash, user_id, active_household_id, expires_at)
      values (${input.codeHash}, ${input.userId}, ${input.activeHouseholdId}, ${input.expiresAt})
    `;
  }

  async consumeOAuthExchangeCode(
    codeHash: string,
  ): Promise<OAuthExchangeRecord | null> {
    await this.ensureSchema();
    const rows = await this.sql`
      delete from public.oauth_exchange_codes
      where code_hash = ${codeHash}
      returning user_id, active_household_id, expires_at
    `;
    const row = rows[0];
    if (!row) return null;
    if (Date.parse(asIso(row.expires_at)) <= Date.now()) return null;
    return {
      userId: String(row.user_id),
      activeHouseholdId: row.active_household_id
        ? String(row.active_household_id)
        : null,
    };
  }

  async createSession(input: {
    id: string;
    tokenHash: string;
    userId: string;
    expiresAt: string;
  }): Promise<void> {
    await this.ensureSchema();
    await this.sql`
      insert into public.sessions (id, token_hash, user_id, expires_at)
      values (${input.id}, ${input.tokenHash}, ${input.userId}, ${input.expiresAt})
    `;
  }

  async getUserBySessionHash(tokenHash: string): Promise<UserPublic | null> {
    await this.ensureSchema();
    const rows = await this.sql`
      select u.id, u.email, u.display_name, u.avatar_url, u.created_at
      from public.sessions s
      join public.users u on u.id = s.user_id
      where s.token_hash = ${tokenHash}
        and s.expires_at > now()
      limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
      createdAt: asIso(row.created_at),
    };
  }

  async deleteSessionByHash(tokenHash: string): Promise<void> {
    await this.ensureSchema();
    await this.sql`
      delete from public.sessions where token_hash = ${tokenHash}
    `;
  }

  async createHousehold(
    data: HouseholdData,
    ownerUserId: string,
  ): Promise<HouseholdData> {
    await this.ensureSchema();
    const id = data.token;
    await this.sql`
      insert into public.households_v2 (id, name, data, created_at, updated_at)
      values (${id}, ${data.name}, ${JSON.stringify(data)}::jsonb, ${data.createdAt}, ${data.updatedAt})
    `;
    await this.sql`
      insert into public.household_members (household_id, user_id, role)
      values (${id}, ${ownerUserId}, 'owner')
      on conflict (household_id, user_id) do nothing
    `;
    return data;
  }

  async getHousehold(householdId: string): Promise<HouseholdData | null> {
    await this.ensureSchema();
    const rows = await this.sql`
      select data from public.households_v2 where id = ${householdId} limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    return row.data as HouseholdData;
  }

  async saveHousehold(data: HouseholdData): Promise<HouseholdData> {
    await this.ensureSchema();
    const updated: HouseholdData = {
      ...data,
      updatedAt: new Date().toISOString(),
    };
    await this.sql`
      update public.households_v2
      set name = ${updated.name},
          data = ${JSON.stringify(updated)}::jsonb,
          updated_at = ${updated.updatedAt}
      where id = ${updated.token}
    `;
    return updated;
  }

  async listUserHouseholds(userId: string): Promise<HouseholdSummary[]> {
    await this.ensureSchema();
    const rows = await this.sql`
      select
        h.id,
        h.name,
        h.data,
        h.updated_at,
        m.role,
        (select count(*)::int from public.household_members hm where hm.household_id = h.id) as member_count
      from public.household_members m
      join public.households_v2 h on h.id = m.household_id
      where m.user_id = ${userId}
      order by h.updated_at desc
    `;
    return rows.map((row) => {
      const data = row.data as HouseholdData;
      return {
        id: String(row.id),
        name: String(row.name),
        role: row.role as MemberRole,
        memberCount: Number(row.member_count ?? 1),
        toBuyCount: countItemsToBuy(data?.items ?? []),
        updatedAt: asIso(row.updated_at),
      };
    });
  }

  async getMemberRole(
    householdId: string,
    userId: string,
  ): Promise<MemberRole | null> {
    await this.ensureSchema();
    const rows = await this.sql`
      select role from public.household_members
      where household_id = ${householdId} and user_id = ${userId}
      limit 1
    `;
    return (rows[0]?.role as MemberRole) ?? null;
  }

  async listMembers(householdId: string): Promise<HouseholdMemberInfo[]> {
    await this.ensureSchema();
    const rows = await this.sql`
      select u.id as user_id, u.email, u.display_name, m.role, m.joined_at
      from public.household_members m
      join public.users u on u.id = m.user_id
      where m.household_id = ${householdId}
      order by case when m.role = 'owner' then 0 else 1 end, m.joined_at asc
    `;
    return rows.map((row) => ({
      userId: String(row.user_id),
      email: String(row.email),
      displayName: String(row.display_name),
      role: row.role as MemberRole,
      joinedAt: asIso(row.joined_at),
    }));
  }

  async addMember(
    householdId: string,
    userId: string,
    role: MemberRole,
  ): Promise<void> {
    await this.ensureSchema();
    await this.sql`
      insert into public.household_members (household_id, user_id, role)
      values (${householdId}, ${userId}, ${role})
      on conflict (household_id, user_id) do nothing
    `;
  }

  async updateMemberRole(
    householdId: string,
    userId: string,
    role: MemberRole,
  ): Promise<void> {
    await this.ensureSchema();
    await this.sql`
      update public.household_members
      set role = ${role}
      where household_id = ${householdId} and user_id = ${userId}
    `;
  }

  async removeMember(householdId: string, userId: string): Promise<void> {
    await this.ensureSchema();
    await this.sql`
      delete from public.household_members
      where household_id = ${householdId} and user_id = ${userId}
    `;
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
    await this.ensureSchema();
    const rows = await this.sql`
      insert into public.household_invitations (
        id, household_id, code, invited_email, role, created_by, expires_at
      )
      values (
        ${input.id},
        ${input.householdId},
        ${input.code},
        ${input.invitedEmail},
        ${input.role},
        ${input.createdBy},
        ${input.expiresAt}
      )
      returning id, household_id, code, invited_email, role, created_by, accepted_by, expires_at, revoked_at, created_at
    `;
    const row = rows[0];
    return {
      id: String(row.id),
      householdId: String(row.household_id),
      code: String(row.code),
      invitedEmail: row.invited_email ? String(row.invited_email) : null,
      role: row.role as MemberRole,
      createdBy: String(row.created_by),
      acceptedBy: row.accepted_by ? String(row.accepted_by) : null,
      expiresAt: asIso(row.expires_at),
      revokedAt: row.revoked_at ? asIso(row.revoked_at) : null,
      createdAt: asIso(row.created_at),
    };
  }

  async getInvitationByCode(code: string): Promise<InvitationInfo | null> {
    await this.ensureSchema();
    const rows = await this.sql`
      select
        i.id,
        i.household_id,
        h.name as household_name,
        i.code,
        i.invited_email,
        i.role,
        i.created_by,
        u.display_name as created_by_name,
        i.accepted_by,
        i.expires_at,
        i.revoked_at,
        i.created_at
      from public.household_invitations i
      join public.households_v2 h on h.id = i.household_id
      join public.users u on u.id = i.created_by
      where i.code = ${code}
      limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    return {
      id: String(row.id),
      householdId: String(row.household_id),
      householdName: String(row.household_name),
      code: String(row.code),
      invitedEmail: row.invited_email ? String(row.invited_email) : null,
      role: row.role as MemberRole,
      createdBy: String(row.created_by),
      createdByName: String(row.created_by_name),
      acceptedBy: row.accepted_by ? String(row.accepted_by) : null,
      expiresAt: asIso(row.expires_at),
      revokedAt: row.revoked_at ? asIso(row.revoked_at) : null,
      createdAt: asIso(row.created_at),
    };
  }

  async listHouseholdInvitations(householdId: string): Promise<InvitationInfo[]> {
    await this.ensureSchema();
    const rows = await this.sql`
      select
        i.id,
        i.household_id,
        i.code,
        i.invited_email,
        i.role,
        i.created_by,
        i.accepted_by,
        i.expires_at,
        i.revoked_at,
        i.created_at
      from public.household_invitations i
      where i.household_id = ${householdId}
        and i.revoked_at is null
        and i.accepted_by is null
        and i.expires_at > now()
      order by i.created_at desc
    `;
    return rows.map((row) => ({
      id: String(row.id),
      householdId: String(row.household_id),
      code: String(row.code),
      invitedEmail: row.invited_email ? String(row.invited_email) : null,
      role: row.role as MemberRole,
      createdBy: String(row.created_by),
      acceptedBy: row.accepted_by ? String(row.accepted_by) : null,
      expiresAt: asIso(row.expires_at),
      revokedAt: row.revoked_at ? asIso(row.revoked_at) : null,
      createdAt: asIso(row.created_at),
    }));
  }

  async listPendingInvitesForEmail(email: string): Promise<InvitationInfo[]> {
    await this.ensureSchema();
    const rows = await this.sql`
      select
        i.id,
        i.household_id,
        h.name as household_name,
        i.code,
        i.invited_email,
        i.role,
        i.created_by,
        u.display_name as created_by_name,
        i.accepted_by,
        i.expires_at,
        i.revoked_at,
        i.created_at
      from public.household_invitations i
      join public.households_v2 h on h.id = i.household_id
      join public.users u on u.id = i.created_by
      where i.invited_email = ${email}
        and i.revoked_at is null
        and i.accepted_by is null
        and i.expires_at > now()
      order by i.created_at desc
    `;
    return rows.map((row) => ({
      id: String(row.id),
      householdId: String(row.household_id),
      householdName: String(row.household_name),
      code: String(row.code),
      invitedEmail: row.invited_email ? String(row.invited_email) : null,
      role: row.role as MemberRole,
      createdBy: String(row.created_by),
      createdByName: String(row.created_by_name),
      acceptedBy: row.accepted_by ? String(row.accepted_by) : null,
      expiresAt: asIso(row.expires_at),
      revokedAt: row.revoked_at ? asIso(row.revoked_at) : null,
      createdAt: asIso(row.created_at),
    }));
  }

  async acceptInvitation(
    inviteId: string,
    householdId: string,
    userId: string,
    role: MemberRole,
  ): Promise<void> {
    await this.ensureSchema();
    await this.sql`
      insert into public.household_members (household_id, user_id, role)
      values (${householdId}, ${userId}, ${role})
      on conflict (household_id, user_id) do nothing
    `;
    await this.sql`
      update public.household_invitations
      set accepted_by = ${userId}
      where id = ${inviteId}
    `;
  }

  async revokeInvitation(householdId: string, inviteId: string): Promise<boolean> {
    await this.ensureSchema();
    const rows = await this.sql`
      update public.household_invitations
      set revoked_at = now()
      where id = ${inviteId} and household_id = ${householdId} and revoked_at is null
      returning id
    `;
    return rows.length > 0;
  }
}
