import { z } from "zod";
import { ICON_IDS, SHOP_TAGS } from "./types";

const stockStatusSchema = z.enum(["plenty", "low", "out"]);
const trackingModeSchema = z.enum(["count", "level"]);
const iconSchema = z.enum(ICON_IDS);
const shopTagSchema = z.enum(SHOP_TAGS);

const photoDataUrlSchema = z
  .string()
  .max(800_000, "Photo is too large")
  .refine(
    (value) => value.startsWith("data:image/"),
    "Photo must be an image data URL",
  );

export const createHouseholdSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  starterPack: z.boolean().optional(),
});

export const updateHouseholdSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  loadStarterPack: z.boolean().optional(),
});

export const createRoomSchema = z.object({
  name: z.string().trim().min(1, "Enter a room name").max(40),
});

export const createItemSchema = z.object({
  name: z.string().trim().min(1, "Enter an item name").max(60),
  roomId: z.string().trim().min(1).max(60),
  icon: iconSchema.default("box"),
  photoDataUrl: photoDataUrlSchema.optional(),
  buyNote: z.string().trim().max(80).optional(),
  shopTag: shopTagSchema.optional(),
  trackingMode: trackingModeSchema.default("count"),
  quantity: z.number().int().min(0).max(999).optional(),
  unitLabel: z.string().trim().max(24).optional(),
  lowThreshold: z.number().int().min(0).max(999).optional(),
  restockTarget: z.number().int().min(1).max(999).optional(),
  levelStatus: stockStatusSchema.optional(),
});

export const updateItemSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  roomId: z.string().trim().min(1).max(60).optional(),
  icon: iconSchema.optional(),
  photoDataUrl: photoDataUrlSchema.nullable().optional(),
  buyNote: z.string().trim().max(80).nullable().optional(),
  shopTag: shopTagSchema.nullable().optional(),
  trackingMode: trackingModeSchema.optional(),
  quantity: z.number().int().min(0).max(999).optional(),
  unitLabel: z.string().trim().max(24).optional(),
  lowThreshold: z.number().int().min(0).max(999).optional(),
  restockTarget: z.number().int().min(1).max(999).optional(),
  levelStatus: stockStatusSchema.optional(),
  order: z.number().int().min(0).max(10_000).optional(),
});

export const batchUpdateItemsSchema = z.object({
  updates: z
    .array(
      z.object({
        itemId: z.string().trim().min(1).max(80),
        patch: updateItemSchema,
      }),
    )
    .min(1)
    .max(100),
});

export function isValidToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{8,80}$/.test(token);
}

export const registerSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(120),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(128),
  displayName: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(50),
  inviteCode: z.string().trim().max(32).optional(),
  starterPack: z.boolean().optional(),
  homeName: z.string().trim().min(1).max(60).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(120),
  password: z.string().min(1, "Enter your password.").max(128),
});

export const createInviteSchema = z.object({
  invitedEmail: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(120)
    .optional()
    .or(z.literal("")),
  role: z.enum(["owner", "member"]).default("member"),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(["owner", "member"]),
});
