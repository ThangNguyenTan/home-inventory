import type { HouseholdData } from "@/lib/domain/types";

export type MemberRole = "owner" | "member";

export interface UserRecord {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

export interface UserPublic {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface HouseholdMemberInfo {
  userId: string;
  email: string;
  displayName: string;
  role: MemberRole;
  joinedAt: string;
}

export interface InvitationInfo {
  id: string;
  householdId: string;
  householdName?: string;
  code: string;
  invitedEmail: string | null;
  role: MemberRole;
  createdBy: string;
  createdByName?: string;
  expiresAt: string;
  acceptedBy: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface HouseholdSummary {
  id: string;
  name: string;
  role: MemberRole;
  memberCount: number;
  toBuyCount: number;
  updatedAt: string;
}

export interface AuthenticatedHouseholdResponse {
  household: HouseholdData;
  role: MemberRole;
  members: HouseholdMemberInfo[];
  invitations: InvitationInfo[];
}

export function toPublicUser(user: UserRecord): UserPublic {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    createdAt: user.createdAt,
  };
}
