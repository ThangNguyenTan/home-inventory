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

export interface AppDatabase {
  readonly kind: "neon" | "local";
  ping(): Promise<void>;

  createUser(input: {
    id: string;
    email: string;
    displayName: string;
    passwordHash: string;
    googleSub?: string | null;
    avatarUrl?: string | null;
  }): Promise<UserRecord>;
  getUserByEmail(email: string): Promise<UserRecord | null>;
  getUserById(userId: string): Promise<UserRecord | null>;
  getUserByGoogleSub(googleSub: string): Promise<UserRecord | null>;
  linkGoogleAccount(
    userId: string,
    googleSub: string,
    avatarUrl: string | null,
  ): Promise<UserRecord>;

  createOAuthState(input: {
    state: string;
    platform: "web" | "mobile";
    redirectUri: string | null;
    inviteCode: string | null;
    expiresAt: string;
  }): Promise<void>;
  consumeOAuthState(state: string): Promise<OAuthStateRecord | null>;

  createOAuthExchangeCode(input: {
    codeHash: string;
    userId: string;
    activeHouseholdId: string | null;
    expiresAt: string;
  }): Promise<void>;
  consumeOAuthExchangeCode(
    codeHash: string,
  ): Promise<OAuthExchangeRecord | null>;

  createSession(input: {
    id: string;
    tokenHash: string;
    userId: string;
    expiresAt: string;
  }): Promise<void>;
  getUserBySessionHash(tokenHash: string): Promise<UserPublic | null>;
  deleteSessionByHash(tokenHash: string): Promise<void>;

  createHousehold(data: HouseholdData, ownerUserId: string): Promise<HouseholdData>;
  getHousehold(householdId: string): Promise<HouseholdData | null>;
  saveHousehold(data: HouseholdData): Promise<HouseholdData>;
  listUserHouseholds(userId: string): Promise<HouseholdSummary[]>;

  getMemberRole(householdId: string, userId: string): Promise<MemberRole | null>;
  listMembers(householdId: string): Promise<HouseholdMemberInfo[]>;
  addMember(householdId: string, userId: string, role: MemberRole): Promise<void>;
  updateMemberRole(
    householdId: string,
    userId: string,
    role: MemberRole,
  ): Promise<void>;
  removeMember(householdId: string, userId: string): Promise<void>;

  createInvitation(input: {
    id: string;
    householdId: string;
    code: string;
    invitedEmail: string | null;
    role: MemberRole;
    createdBy: string;
    expiresAt: string;
  }): Promise<InvitationInfo>;
  getInvitationByCode(code: string): Promise<InvitationInfo | null>;
  listHouseholdInvitations(householdId: string): Promise<InvitationInfo[]>;
  listPendingInvitesForEmail(email: string): Promise<InvitationInfo[]>;
  acceptInvitation(
    inviteId: string,
    householdId: string,
    userId: string,
    role: MemberRole,
  ): Promise<void>;
  revokeInvitation(householdId: string, inviteId: string): Promise<boolean>;
}
