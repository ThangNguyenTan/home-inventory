import { describe, expect, it } from "vitest";
import { ICON_IDS } from "@/lib/domain/types";
import {
  formatLocalizedQuantity,
  formatMessage,
  getLocalizedItemName,
  getLocalizedRoomName,
  ICON_LABELS_BY_LOCALE,
  MESSAGES,
} from "./translations";

describe("i18n translations", () => {
  it("keeps EN and VI keys aligned and non-empty", () => {
    const enKeys = Object.keys(MESSAGES.en).sort();
    const viKeys = Object.keys(MESSAGES.vi).sort();
    expect(viKeys).toEqual(enKeys);

    for (const key of enKeys as Array<keyof typeof MESSAGES.en>) {
      expect(MESSAGES.en[key].trim().length).toBeGreaterThan(0);
      expect(MESSAGES.vi[key].trim().length).toBeGreaterThan(0);
    }
  });

  it("contains zero em dashes in EN and VI copy", () => {
    const allValues = [
      ...Object.values(MESSAGES.en),
      ...Object.values(MESSAGES.vi),
      ...Object.values(ICON_LABELS_BY_LOCALE.en),
      ...Object.values(ICON_LABELS_BY_LOCALE.vi),
    ];
    for (const value of allValues) {
      expect(value).not.toContain("\u2014");
    }
  });

  it("provides labels for all 16 household icons in EN and VI", () => {
    for (const iconId of ICON_IDS) {
      expect(ICON_LABELS_BY_LOCALE.en[iconId].length).toBeGreaterThan(0);
      expect(ICON_LABELS_BY_LOCALE.vi[iconId].length).toBeGreaterThan(0);
    }
  });

  it("localizes default room and item names while preserving custom edits", () => {
    expect(getLocalizedRoomName({ id: "bathroom", name: "Bathroom" }, "vi")).toBe(
      "Phòng tắm",
    );
    expect(
      getLocalizedRoomName({ id: "bathroom", name: "Master Bath" }, "vi"),
    ).toBe("Master Bath");
    expect(
      getLocalizedRoomName({ id: "room-custom", name: "Balcony" }, "vi"),
    ).toBe("Balcony");

    expect(
      getLocalizedItemName({ id: "item-toothpaste", name: "Toothpaste" }, "vi"),
    ).toBe("Kem đánh răng");
    expect(
      getLocalizedItemName({ id: "item-toothpaste", name: "Sensodyne" }, "vi"),
    ).toBe("Sensodyne");
    expect(
      getLocalizedItemName({ id: "item-toothpaste", name: "Toothpaste" }, "en"),
    ).toBe("Toothpaste");
  });

  it("formats quantities naturally in EN and VI", () => {
    expect(
      formatLocalizedQuantity({ quantity: 1, unitLabel: "box" }, "en"),
    ).toBe("1 box");
    expect(
      formatLocalizedQuantity({ quantity: 3, unitLabel: "box" }, "en"),
    ).toBe("3 boxes");
    expect(
      formatLocalizedQuantity({ quantity: 3, unitLabel: "box" }, "vi"),
    ).toBe("3 hộp");
    expect(
      formatLocalizedQuantity({ quantity: 2, unitLabel: "tube" }, "vi"),
    ).toBe("2 tuýp");
    expect(
      formatLocalizedQuantity({ quantity: 4, unitLabel: "lốc" }, "vi"),
    ).toBe("4 lốc");
  });

  it("interpolates message placeholders cleanly", () => {
    expect(
      formatMessage(MESSAGES.vi.itemsToBuyPlural, { count: 3 }),
    ).toBe("Cần mua 3 món");
    expect(
      formatMessage(MESSAGES.en.itemsToBuySingular, { count: 1 }),
    ).toBe("1 item to buy");
  });
});
