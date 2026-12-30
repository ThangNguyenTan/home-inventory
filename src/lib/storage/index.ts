import crypto from "node:crypto";
import { LocalFileStore } from "./local-store";
import { SupabaseStore } from "./supabase-store";
import type { HouseholdStore } from "./types";

let cachedStore: HouseholdStore | null = null;

export function getStore(): HouseholdStore {
  if (cachedStore) {
    return cachedStore;
  }
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (supabaseUrl && supabaseKey) {
    cachedStore = new SupabaseStore(supabaseUrl, supabaseKey);
  } else {
    cachedStore = new LocalFileStore();
  }
  return cachedStore;
}

export function generateSecureToken(): string {
  return crypto.randomBytes(16).toString("base64url");
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString("hex")}`;
}
