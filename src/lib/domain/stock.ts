import type {
  HouseholdData,
  HouseholdItem,
  IconId,
  Room,
  ShopTag,
  StockStatus,
} from "./types";

export const ICON_LABELS: Record<IconId, string> = {
  toothpaste: "Toothpaste",
  tissues: "Tissues",
  napkins: "Napkins",
  toothbrush: "Toothbrush",
  "toilet-paper": "Toilet paper",
  "hand-soap": "Hand soap",
  "dish-soap": "Dish soap",
  shampoo: "Shampoo",
  laundry: "Laundry",
  "trash-bags": "Trash bags",
  "paper-towels": "Paper towels",
  sponge: "Sponge",
  mouthwash: "Mouthwash",
  "cotton-swabs": "Cotton swabs",
  batteries: "Batteries",
  box: "Other item",
};

export function getItemStatus(item: HouseholdItem): StockStatus {
  if (item.trackingMode === "level") {
    return item.levelStatus;
  }
  if (item.quantity <= 0) {
    return "out";
  }
  if (item.quantity <= item.lowThreshold) {
    return "low";
  }
  return "plenty";
}

export function getStatusLabel(status: StockStatus): string {
  switch (status) {
    case "plenty":
      return "Plenty";
    case "low":
      return "Almost Out";
    case "out":
      return "Out";
  }
}

export function needsBuying(item: HouseholdItem): boolean {
  return getItemStatus(item) !== "plenty";
}

export function countItemsToBuy(items: HouseholdItem[]): number {
  return items.reduce((count, item) => (needsBuying(item) ? count + 1 : count), 0);
}

export function getBuyListGroups(items: HouseholdItem[]): {
  outItems: HouseholdItem[];
  lowItems: HouseholdItem[];
} {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const outItems: HouseholdItem[] = [];
  const lowItems: HouseholdItem[] = [];
  for (const item of sorted) {
    const status = getItemStatus(item);
    if (status === "out") {
      outItems.push(item);
    } else if (status === "low") {
      lowItems.push(item);
    }
  }
  return { outItems, lowItems };
}

export function decrementItem(
  item: HouseholdItem,
  now = new Date().toISOString(),
): HouseholdItem {
  const nextQuantity = Math.max(0, item.quantity - 1);
  if (nextQuantity === item.quantity) {
    return item;
  }
  return {
    ...item,
    quantity: nextQuantity,
    updatedAt: now,
  };
}

export function incrementItem(
  item: HouseholdItem,
  now = new Date().toISOString(),
): HouseholdItem {
  return {
    ...item,
    quantity: item.quantity + 1,
    updatedAt: now,
  };
}

export function setItemLevel(
  item: HouseholdItem,
  status: StockStatus,
  now = new Date().toISOString(),
): HouseholdItem {
  return {
    ...item,
    levelStatus: status,
    updatedAt: now,
  };
}

export function markItemBought(
  item: HouseholdItem,
  now = new Date().toISOString(),
): HouseholdItem {
  if (item.trackingMode === "level") {
    return {
      ...item,
      levelStatus: "plenty",
      updatedAt: now,
    };
  }
  const target = Math.max(1, item.restockTarget);
  const nextQuantity = Math.max(item.quantity + 1, target);
  return {
    ...item,
    quantity: nextQuantity,
    updatedAt: now,
  };
}

export function formatQuantityLabel(item: HouseholdItem): string {
  const unit = item.unitLabel.trim();
  if (!unit) {
    return `${item.quantity}`;
  }
  if (item.quantity === 1) {
    return `1 ${unit}`;
  }
  // Simple human pluralization for common household units
  const lower = unit.toLowerCase();
  if (lower.endsWith("s")) {
    return `${item.quantity} ${unit}`;
  }
  if (lower.endsWith("x") || lower.endsWith("ch") || lower.endsWith("sh")) {
    return `${item.quantity} ${unit}es`;
  }
  return `${item.quantity} ${unit}s`;
}

export function createDefaultRooms(): Room[] {
  return [
    { id: "bathroom", name: "Bathroom", order: 0 },
    { id: "kitchen", name: "Kitchen", order: 1 },
    { id: "bedroom", name: "Bedroom", order: 2 },
    { id: "laundry", name: "Laundry", order: 3 },
  ];
}

export function createStarterItems(now = new Date().toISOString()): HouseholdItem[] {
  return [
    {
      id: "item-toothpaste",
      name: "Toothpaste",
      roomId: "bathroom",
      icon: "toothpaste",
      trackingMode: "count",
      quantity: 1,
      unitLabel: "tube",
      lowThreshold: 1,
      restockTarget: 3,
      levelStatus: "low",
      order: 0,
      updatedAt: now,
    },
    {
      id: "item-tissues",
      name: "Facial Tissues",
      roomId: "bedroom",
      icon: "tissues",
      trackingMode: "count",
      quantity: 3,
      unitLabel: "box",
      lowThreshold: 1,
      restockTarget: 4,
      levelStatus: "plenty",
      order: 1,
      updatedAt: now,
    },
    {
      id: "item-napkins",
      name: "Napkins",
      roomId: "kitchen",
      icon: "napkins",
      trackingMode: "level",
      quantity: 1,
      unitLabel: "pack",
      lowThreshold: 1,
      restockTarget: 2,
      levelStatus: "plenty",
      order: 2,
      updatedAt: now,
    },
    {
      id: "item-toothbrushes",
      name: "Toothbrushes",
      roomId: "bathroom",
      icon: "toothbrush",
      trackingMode: "count",
      quantity: 0,
      unitLabel: "brush",
      lowThreshold: 1,
      restockTarget: 2,
      levelStatus: "out",
      order: 3,
      updatedAt: now,
    },
    {
      id: "item-toilet-paper",
      name: "Toilet Paper",
      roomId: "bathroom",
      icon: "toilet-paper",
      trackingMode: "count",
      quantity: 6,
      unitLabel: "roll",
      lowThreshold: 2,
      restockTarget: 12,
      levelStatus: "plenty",
      order: 4,
      updatedAt: now,
    },
    {
      id: "item-hand-soap",
      name: "Hand Soap",
      roomId: "bathroom",
      icon: "hand-soap",
      trackingMode: "level",
      quantity: 1,
      unitLabel: "bottle",
      lowThreshold: 1,
      restockTarget: 2,
      levelStatus: "plenty",
      order: 5,
      updatedAt: now,
    },
    {
      id: "item-dish-soap",
      name: "Dish Soap",
      roomId: "kitchen",
      icon: "dish-soap",
      trackingMode: "level",
      quantity: 1,
      unitLabel: "bottle",
      lowThreshold: 1,
      restockTarget: 2,
      levelStatus: "plenty",
      order: 6,
      updatedAt: now,
    },
    {
      id: "item-laundry",
      name: "Laundry Detergent",
      roomId: "laundry",
      icon: "laundry",
      trackingMode: "level",
      quantity: 1,
      unitLabel: "bottle",
      lowThreshold: 1,
      restockTarget: 2,
      levelStatus: "plenty",
      order: 7,
      updatedAt: now,
    },
  ];
}

export function createStarterHouseholdData(
  token: string,
  includeStarterItems: boolean,
  name = "Our Home",
  now = new Date().toISOString(),
): HouseholdData {
  return {
    token,
    name: name.trim() || "Our Home",
    rooms: createDefaultRooms(),
    items: includeStarterItems ? createStarterItems(now) : [],
    createdAt: now,
    updatedAt: now,
  };
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function formatRelativeTime(
  isoDate: string,
  locale: "en" | "vi",
  nowMs = Date.now(),
): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) {
    return "";
  }
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) {
    return locale === "vi" ? "vừa xong" : "just now";
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return locale === "vi" ? `${diffMin} phút trước` : `${diffMin}m ago`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return locale === "vi" ? `${diffHr} giờ trước` : `${diffHr}h ago`;
  }
  const diffDay = Math.floor(diffHr / 24);
  return locale === "vi" ? `${diffDay} ngày trước` : `${diffDay}d ago`;
}

export function matchesItemSearch(
  item: HouseholdItem,
  query: string,
  localizedName: string,
  roomName: string,
): boolean {
  const needle = normalizeSearchText(query);
  if (!needle) {
    return true;
  }
  const haystack = normalizeSearchText(
    [item.name, localizedName, roomName, item.buyNote ?? ""].join(" "),
  );
  return haystack.includes(needle);
}

export function formatShoppingListText(params: {
  title: string;
  outHeading: string;
  lowHeading: string;
  outItems: HouseholdItem[];
  lowItems: HouseholdItem[];
  getName: (item: HouseholdItem) => string;
  getDetail: (item: HouseholdItem) => string;
  getShopLabel: (tag: ShopTag) => string;
}): string {
  const lines: string[] = [params.title];
  const formatLine = (item: HouseholdItem) => {
    const parts = [params.getName(item), params.getDetail(item)];
    if (item.buyNote?.trim()) {
      parts.push(item.buyNote.trim());
    }
    if (item.shopTag) {
      parts.push(params.getShopLabel(item.shopTag));
    }
    return `- ${parts.join(", ")}`;
  };
  if (params.outItems.length > 0) {
    lines.push("", params.outHeading);
    for (const item of params.outItems) {
      lines.push(formatLine(item));
    }
  }
  if (params.lowItems.length > 0) {
    lines.push("", params.lowHeading);
    for (const item of params.lowItems) {
      lines.push(formatLine(item));
    }
  }
  return lines.join("\n");
}
