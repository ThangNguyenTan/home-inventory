import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createStarterHouseholdData } from "../domain/stock";
import { LocalFileStore } from "./local-store";

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "home-shelf-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
  );
});

describe("LocalFileStore", () => {
  it("creates, reads, updates, and isolates records", async () => {
    const dir = await makeTempDir();
    const store = new LocalFileStore(dir);

    expect(await store.get("missing-token")).toBeNull();

    const initial = createStarterHouseholdData("tok-alpha-1234", true);
    await store.create(initial);

    const fetched = await store.get("tok-alpha-1234");
    expect(fetched?.items.length).toBe(8);

    if (!fetched) throw new Error("expected record");
    fetched.name = "Updated Home";
    await store.save(fetched);

    const refetched = await store.get("tok-alpha-1234");
    expect(refetched?.name).toBe("Updated Home");
  });

  it("handles concurrent writes without dropping records", async () => {
    const dir = await makeTempDir();
    const store = new LocalFileStore(dir);

    await Promise.all(
      Array.from({ length: 6 }, (_, idx) =>
        store.create(createStarterHouseholdData(`tok-concurrent-${idx}`, false, `Home ${idx}`)),
      ),
    );

    const results = await Promise.all(
      Array.from({ length: 6 }, (_, idx) => store.get(`tok-concurrent-${idx}`)),
    );
    expect(results.map((r) => r?.name)).toEqual([
      "Home 0",
      "Home 1",
      "Home 2",
      "Home 3",
      "Home 4",
      "Home 5",
    ]);
  });

  it("rotates tokens and invalidates the old link immediately", async () => {
    const dir = await makeTempDir();
    const store = new LocalFileStore(dir);

    await store.create(createStarterHouseholdData("old-token-1234", true));
    const rotated = await store.rotateToken("old-token-1234", "new-token-5678");

    expect(rotated?.token).toBe("new-token-5678");
    expect(await store.get("old-token-1234")).toBeNull();
    expect((await store.get("new-token-5678"))?.items.length).toBe(8);
    expect(await store.rotateToken("old-token-1234", "another-9999")).toBeNull();
  });
});
