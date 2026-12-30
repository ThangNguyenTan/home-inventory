import { describe, expect, it } from "vitest";
import {
  countItemsToBuy,
  createStarterHouseholdData,
  decrementItem,
  formatQuantityLabel,
  formatRelativeTime,
  formatShoppingListText,
  getBuyListGroups,
  getItemStatus,
  incrementItem,
  markItemBought,
  matchesItemSearch,
  setItemLevel,
} from "./stock";
import type { HouseholdItem } from "./types";

function makeItem(overrides: Partial<HouseholdItem> = {}): HouseholdItem {
  return {
    id: "test-1",
    name: "Toothpaste",
    roomId: "bathroom",
    icon: "toothpaste",
    trackingMode: "count",
    quantity: 3,
    unitLabel: "tube",
    lowThreshold: 1,
    restockTarget: 3,
    levelStatus: "plenty",
    order: 0,
    updatedAt: "2026-12-27T00:00:00.000Z",
    ...overrides,
  };
}

describe("domain stock rules", () => {
  it("derives status correctly for count items", () => {
    expect(getItemStatus(makeItem({ quantity: 3, lowThreshold: 1 }))).toBe("plenty");
    expect(getItemStatus(makeItem({ quantity: 1, lowThreshold: 1 }))).toBe("low");
    expect(getItemStatus(makeItem({ quantity: 0, lowThreshold: 1 }))).toBe("out");
  });

  it("uses levelStatus directly for level items", () => {
    expect(
      getItemStatus(makeItem({ trackingMode: "level", quantity: 0, levelStatus: "plenty" })),
    ).toBe("plenty");
    expect(
      getItemStatus(makeItem({ trackingMode: "level", quantity: 5, levelStatus: "low" })),
    ).toBe("low");
    expect(
      getItemStatus(makeItem({ trackingMode: "level", quantity: 5, levelStatus: "out" })),
    ).toBe("out");
  });

  it("decrements down to zero and never goes negative", () => {
    const oneLeft = makeItem({ quantity: 1 });
    const zeroLeft = decrementItem(oneLeft);
    expect(zeroLeft.quantity).toBe(0);
    expect(getItemStatus(zeroLeft)).toBe("out");

    const stillZero = decrementItem(zeroLeft);
    expect(stillZero.quantity).toBe(0);
  });

  it("increments count items cleanly", () => {
    const updated = incrementItem(makeItem({ quantity: 1 }));
    expect(updated.quantity).toBe(2);
    expect(getItemStatus(updated)).toBe("plenty");
  });

  it("updates level items directly", () => {
    const levelItem = makeItem({ trackingMode: "level", levelStatus: "plenty" });
    expect(getItemStatus(setItemLevel(levelItem, "low"))).toBe("low");
    expect(getItemStatus(setItemLevel(levelItem, "out"))).toBe("out");
  });

  it("auto-refills smartly on markItemBought for both modes", () => {
    const outCount = makeItem({ quantity: 0, restockTarget: 3 });
    expect(markItemBought(outCount).quantity).toBe(3);

    const lowCountAboveTarget = makeItem({ quantity: 3, lowThreshold: 3, restockTarget: 3 });
    expect(markItemBought(lowCountAboveTarget).quantity).toBe(4);

    const outLevel = makeItem({ trackingMode: "level", levelStatus: "out" });
    expect(markItemBought(outLevel).levelStatus).toBe("plenty");
  });

  it("groups buy list into out and low items preserving order", () => {
    const items = [
      makeItem({ id: "a", order: 2, quantity: 0 }),
      makeItem({ id: "b", order: 1, quantity: 1, lowThreshold: 1 }),
      makeItem({ id: "c", order: 0, quantity: 0 }),
      makeItem({ id: "d", order: 3, quantity: 4, lowThreshold: 1 }),
    ];
    const groups = getBuyListGroups(items);
    expect(groups.outItems.map((i) => i.id)).toEqual(["c", "a"]);
    expect(groups.lowItems.map((i) => i.id)).toEqual(["b"]);
    expect(countItemsToBuy(items)).toBe(3);
  });

  it("formats quantities naturally", () => {
    expect(formatQuantityLabel(makeItem({ quantity: 1, unitLabel: "box" }))).toBe("1 box");
    expect(formatQuantityLabel(makeItem({ quantity: 3, unitLabel: "box" }))).toBe("3 boxes");
    expect(formatQuantityLabel(makeItem({ quantity: 2, unitLabel: "tube" }))).toBe("2 tubes");
    expect(formatQuantityLabel(makeItem({ quantity: 0, unitLabel: "roll" }))).toBe("0 rolls");
  });

  it("creates a valid starter household with both modes and buy-list examples", () => {
    const starter = createStarterHouseholdData("token12345", true);
    expect(starter.rooms.length).toBe(4);
    expect(starter.items.length).toBe(8);
    expect(starter.items.some((i) => i.trackingMode === "count")).toBe(true);
    expect(starter.items.some((i) => i.trackingMode === "level")).toBe(true);
    expect(countItemsToBuy(starter.items)).toBeGreaterThanOrEqual(2);

    const blank = createStarterHouseholdData("blank12345", false);
    expect(blank.rooms.length).toBe(4);
    expect(blank.items.length).toBe(0);
  });

  it("formats relative timestamps in EN and VI", () => {
    const base = Date.parse("2026-12-30T12:00:00.000Z");
    expect(formatRelativeTime("2026-12-30T11:59:30.000Z", "en", base)).toBe("just now");
    expect(formatRelativeTime("2026-12-30T11:59:30.000Z", "vi", base)).toBe("vừa xong");
    expect(formatRelativeTime("2026-12-30T11:55:00.000Z", "en", base)).toBe("5m ago");
    expect(formatRelativeTime("2026-12-30T11:55:00.000Z", "vi", base)).toBe("5 phút trước");
    expect(formatRelativeTime("2026-12-30T09:00:00.000Z", "en", base)).toBe("3h ago");
    expect(formatRelativeTime("2026-12-28T12:00:00.000Z", "vi", base)).toBe("2 ngày trước");
    expect(formatRelativeTime("invalid", "en", base)).toBe("");
  });

  it("matches search across Vietnamese diacritics, room names, and buying notes", () => {
    const item = makeItem({
      name: "Toothpaste",
      buyNote: "Colgate Total 150g bạc hà",
    });
    expect(matchesItemSearch(item, "kem danh rang", "Kem đánh răng", "Phòng tắm")).toBe(true);
    expect(matchesItemSearch(item, "bac ha", "Kem đánh răng", "Phòng tắm")).toBe(true);
    expect(matchesItemSearch(item, "phong tam", "Kem đánh răng", "Phòng tắm")).toBe(true);
    expect(matchesItemSearch(item, "shampoo", "Kem đánh răng", "Phòng tắm")).toBe(false);
    expect(matchesItemSearch(item, "   ", "Kem đánh răng", "Phòng tắm")).toBe(true);
  });

  it("formats plain-text shopping list with notes, store tags, and zero em dashes", () => {
    const outItem = makeItem({
      id: "o1",
      name: "Toothbrushes",
      quantity: 0,
      buyNote: "Soft bristle",
      shopTag: "pharmacy",
    });
    const lowItem = makeItem({
      id: "l1",
      name: "Tissues",
      quantity: 1,
      shopTag: "supermarket",
    });
    const text = formatShoppingListText({
      title: "Our Home (To Buy)",
      outHeading: "Out Now (1)",
      lowHeading: "Almost Out (1)",
      outItems: [outItem],
      lowItems: [lowItem],
      getName: (i) => i.name,
      getDetail: (i) => `${i.quantity} left`,
      getShopLabel: (tag) => (tag === "pharmacy" ? "Pharmacy" : "Supermarket"),
    });
    expect(text).toContain("Our Home (To Buy)");
    expect(text).toContain("- Toothbrushes, 0 left, Soft bristle, Pharmacy");
    expect(text).toContain("- Tissues, 1 left, Supermarket");
    expect(text).not.toContain("—");
  });
});
