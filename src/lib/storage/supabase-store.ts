import type { HouseholdData } from "../domain/types";
import type { HouseholdStore } from "./types";

interface HouseholdRow {
  token: string;
  data: HouseholdData;
  updated_at: string;
}

export class SupabaseStore implements HouseholdStore {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(url: string, serviceRoleKey: string) {
    this.baseUrl = `${url.replace(/\/$/, "")}/rest/v1/households`;
    this.apiKey = serviceRoleKey;
  }

  private headers(extra?: Record<string, string>): HeadersInit {
    return {
      apikey: this.apiKey,
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
      ...extra,
    };
  }

  async get(token: string): Promise<HouseholdData | null> {
    const query = `?token=eq.${encodeURIComponent(token)}&select=data&limit=1`;
    const res = await fetch(`${this.baseUrl}${query}`, {
      headers: this.headers(),
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Supabase read failed: ${res.status}`);
    }
    const rows = (await res.json()) as Array<{ data: HouseholdData }>;
    return rows[0]?.data ?? null;
  }

  async create(data: HouseholdData): Promise<HouseholdData> {
    const row: HouseholdRow = {
      token: data.token,
      data,
      updated_at: data.updatedAt,
    };
    const res = await fetch(this.baseUrl, {
      method: "POST",
      headers: this.headers({ Prefer: "return=representation" }),
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      throw new Error(`Supabase create failed: ${res.status}`);
    }
    const rows = (await res.json()) as HouseholdRow[];
    return rows[0]?.data ?? data;
  }

  async save(data: HouseholdData): Promise<HouseholdData> {
    const updated: HouseholdData = {
      ...data,
      updatedAt: new Date().toISOString(),
    };
    const query = `?token=eq.${encodeURIComponent(data.token)}`;
    const res = await fetch(`${this.baseUrl}${query}`, {
      method: "PATCH",
      headers: this.headers({ Prefer: "return=representation" }),
      body: JSON.stringify({ data: updated, updated_at: updated.updatedAt }),
    });
    if (!res.ok) {
      throw new Error(`Supabase update failed: ${res.status}`);
    }
    return updated;
  }

  async rotateToken(
    oldToken: string,
    newToken: string,
  ): Promise<HouseholdData | null> {
    const existing = await this.get(oldToken);
    if (!existing) {
      return null;
    }
    const rotated: HouseholdData = {
      ...existing,
      token: newToken,
      updatedAt: new Date().toISOString(),
    };
    await this.create(rotated);
    const deleteRes = await fetch(
      `${this.baseUrl}?token=eq.${encodeURIComponent(oldToken)}`,
      {
        method: "DELETE",
        headers: this.headers(),
      },
    );
    if (!deleteRes.ok) {
      throw new Error(`Supabase rotate delete failed: ${deleteRes.status}`);
    }
    return rotated;
  }
}
