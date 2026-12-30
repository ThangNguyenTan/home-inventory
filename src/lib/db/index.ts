import { LocalAppDatabase } from "./local-db";
import { NeonAppDatabase } from "./neon-db";
import type { AppDatabase } from "./types";

let cachedDb: AppDatabase | null = null;

export function getDb(): AppDatabase {
  if (cachedDb) {
    return cachedDb;
  }
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    cachedDb = new NeonAppDatabase(databaseUrl);
  } else {
    cachedDb = new LocalAppDatabase();
  }
  return cachedDb;
}
