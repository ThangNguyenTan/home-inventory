export type StockStatus = "plenty" | "low" | "out";

export type TrackingMode = "count" | "level";

export const ICON_IDS = [
  "toothpaste",
  "tissues",
  "napkins",
  "toothbrush",
  "toilet-paper",
  "hand-soap",
  "dish-soap",
  "shampoo",
  "laundry",
  "trash-bags",
  "paper-towels",
  "sponge",
  "mouthwash",
  "cotton-swabs",
  "batteries",
  "box",
] as const;

export type IconId = (typeof ICON_IDS)[number];

export interface Room {
  id: string;
  name: string;
  order: number;
}

export const SHOP_TAGS = [
  "supermarket",
  "pharmacy",
  "online",
  "market",
] as const;

export type ShopTag = (typeof SHOP_TAGS)[number];

export interface HouseholdItem {
  id: string;
  name: string;
  roomId: string;
  icon: IconId;
  photoDataUrl?: string;
  buyNote?: string;
  shopTag?: ShopTag;
  updatedByName?: string;
  trackingMode: TrackingMode;
  quantity: number;
  unitLabel: string;
  lowThreshold: number;
  restockTarget: number;
  levelStatus: StockStatus;
  order: number;
  updatedAt: string;
}

export interface HouseholdData {
  token: string;
  name: string;
  rooms: Room[];
  items: HouseholdItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemInput {
  name: string;
  roomId: string;
  icon: IconId;
  photoDataUrl?: string;
  buyNote?: string;
  shopTag?: ShopTag;
  trackingMode: TrackingMode;
  quantity?: number;
  unitLabel?: string;
  lowThreshold?: number;
  restockTarget?: number;
  levelStatus?: StockStatus;
}

export interface UpdateItemInput {
  name?: string;
  roomId?: string;
  icon?: IconId;
  photoDataUrl?: string | null;
  buyNote?: string | null;
  shopTag?: ShopTag | null;
  trackingMode?: TrackingMode;
  quantity?: number;
  unitLabel?: string;
  lowThreshold?: number;
  restockTarget?: number;
  levelStatus?: StockStatus;
  order?: number;
}

export interface SyncConfig {
  serverUrl: string;
  token: string;
}
