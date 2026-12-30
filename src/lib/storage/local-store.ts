import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { HouseholdData } from "../domain/types";
import type { HouseholdStore } from "./types";

type StoreMap = Record<string, HouseholdData>;

export class LocalFileStore implements HouseholdStore {
  private readonly filePath: string;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(dataDir?: string) {
    const resolvedDir =
      dataDir ||
      process.env.HOME_SHELF_DATA_DIR ||
      (process.env.VERCEL === "1"
        ? path.join(os.tmpdir(), "home-shelf-data")
        : path.join(process.cwd(), ".data"));
    this.filePath = path.join(resolvedDir, "households.json");
  }

  private async readAll(): Promise<StoreMap> {
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as StoreMap;
      }
      return {};
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "ENOENT") {
        return {};
      }
      throw err;
    }
  }

  private async writeAll(data: StoreMap): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    const tempPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tempPath, this.filePath);
  }

  private withLock<T>(operation: () => Promise<T>): Promise<T> {
    const run = this.writeChain.then(operation, operation);
    this.writeChain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async get(token: string): Promise<HouseholdData | null> {
    const all = await this.readAll();
    const record = all[token];
    return record ? structuredClone(record) : null;
  }

  async create(data: HouseholdData): Promise<HouseholdData> {
    return this.withLock(async () => {
      const all = await this.readAll();
      all[data.token] = structuredClone(data);
      await this.writeAll(all);
      return structuredClone(data);
    });
  }

  async save(data: HouseholdData): Promise<HouseholdData> {
    return this.withLock(async () => {
      const all = await this.readAll();
      const updated: HouseholdData = {
        ...data,
        updatedAt: new Date().toISOString(),
      };
      all[data.token] = structuredClone(updated);
      await this.writeAll(all);
      return structuredClone(updated);
    });
  }

  async rotateToken(
    oldToken: string,
    newToken: string,
  ): Promise<HouseholdData | null> {
    return this.withLock(async () => {
      const all = await this.readAll();
      const existing = all[oldToken];
      if (!existing) {
        return null;
      }
      const rotated: HouseholdData = {
        ...existing,
        token: newToken,
        updatedAt: new Date().toISOString(),
      };
      delete all[oldToken];
      all[newToken] = structuredClone(rotated);
      await this.writeAll(all);
      return structuredClone(rotated);
    });
  }
}
