import type { HouseholdData } from "../domain/types";

export interface HouseholdStore {
  get(token: string): Promise<HouseholdData | null>;
  create(data: HouseholdData): Promise<HouseholdData>;
  save(data: HouseholdData): Promise<HouseholdData>;
  rotateToken(oldToken: string, newToken: string): Promise<HouseholdData | null>;
}
