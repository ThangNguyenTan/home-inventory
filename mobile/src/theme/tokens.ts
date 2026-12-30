export type ThemeMode = "light" | "dark";

export const LIGHT_COLORS = {
  canvas: "#FBF8F3",
  card: "#FFFFFF",
  border: "#E9E2D8",
  borderStrong: "#D4C9BC",
  ink: "#231F1C",
  inkMuted: "#6B6259",
  inkInverse: "#FFFFFF",
  accent: "#C85A32",
  accentHover: "#AE4A26",
  accentSoft: "#F9EBE4",
  plentyBg: "#EBF5EE",
  plentyBorder: "#B8DFC5",
  plentyInk: "#1F603B",
  plentyDot: "#2B8A52",
  lowBg: "#FFF5E0",
  lowBorder: "#F0CF85",
  lowInk: "#875007",
  lowDot: "#D98212",
  outBg: "#FDECEB",
  outBorder: "#F2B4AE",
  outInk: "#9B251B",
  outDot: "#D63B2F",
  toastBg: "#231F1C",
  toastInk: "#FFFFFF",
  iconTile: "#FBF8F3",
  white: "#FFFFFF",
  scrim: "rgba(35, 31, 28, 0.42)",
} as const;

export const DARK_COLORS = {
  canvas: "#151210",
  card: "#211D1A",
  border: "#342E29",
  borderStrong: "#4A423B",
  ink: "#F4EFEA",
  inkMuted: "#B2A79C",
  inkInverse: "#151210",
  accent: "#C85A32",
  accentHover: "#DF6F45",
  accentSoft: "#35231B",
  plentyBg: "#172B1F",
  plentyBorder: "#2B573C",
  plentyInk: "#8CE0AD",
  plentyDot: "#3EB46D",
  lowBg: "#2E2312",
  lowBorder: "#664C1E",
  lowInk: "#F5C96B",
  lowDot: "#E89B24",
  outBg: "#331917",
  outBorder: "#6E2F2A",
  outInk: "#F8A199",
  outDot: "#EB5B4E",
  toastBg: "#2E2824",
  toastInk: "#F4EFEA",
  iconTile: "#DDD4C8",
  white: "#FFFFFF",
  scrim: "rgba(0, 0, 0, 0.68)",
} as const;

export type ThemeColors = {
  [K in keyof typeof LIGHT_COLORS]: string;
};

export const COLORS: ThemeColors = LIGHT_COLORS;

export const RADIUS = {
  sm: 10,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;
