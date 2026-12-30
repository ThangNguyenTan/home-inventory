# Home Shelf: Architecture Specification

- **Status:** `LOCKED v1.0`
- **Last Updated:** 2026-12-27

## 1. Tech Stack

| Layer | Choice | Why |
| :--- | :--- | :--- |
| Framework | Next.js 15 (App Router) + React 19 | Fast mobile-first SSR/CSR, simple API routes, zero-config Vercel deploy. |
| Language | TypeScript (strict) | Prevents schema drift between domain, API, and UI. |
| Styling | Tailwind CSS v4 + CSS variables | Clean utility styling with `@theme inline` Warm Linen tokens. |
| Validation | Zod | Strict runtime validation on every API route mutation. |
| QR Codes | `qrcode` (local SVG generation) | Crisp offline-capable QR codes for instant partner phone onboarding. |
| Testing | Vitest | Fast unit and storage adapter tests without heavy setup. |

## 2. Domain Model (`src/lib/domain/`)

- **`StockStatus`**: `"plenty" | "low" | "out"`
- **`TrackingMode`**: `"count" | "level"`
- **`IconId`**: 16 curated household icon keys (`toothpaste`, `tissues`, `napkins`, `toothbrush`, `toilet-paper`, `hand-soap`, `dish-soap`, `shampoo`, `laundry`, `trash-bags`, `paper-towels`, `sponge`, `mouthwash`, `cotton-swabs`, `batteries`, `box`)
- **`Room`**: `{ id, name, order }`
- **`HouseholdItem`**:
  - `id`, `name`, `roomId`, `icon`, `photoDataUrl?` (compressed `240x240` JPEG)
  - `trackingMode`: `"count"` or `"level"`
  - Count mode fields: `quantity`, `unitLabel`, `lowThreshold`, `restockTarget`
  - Level mode field: `levelStatus: StockStatus`
  - Metadata: `order`, `updatedAt`
- **`HouseholdData`**: `{ token, name, rooms, items, createdAt, updatedAt }`

Pure stock functions live in `src/lib/domain/stock.ts` with zero I/O so they run identically in tests, server APIs, and optimistic client updates.

## 3. Storage Adapter Pattern (`src/lib/storage/`)

All persistence goes through the `HouseholdStore` interface (`get`, `create`, `save`, `rotateToken`).

1. **Default: `LocalFileStore` (`local-store.ts`)**
   - Atomic temp-file write + rename to `.data/households.json` (configurable via `HOME_SHELF_DATA_DIR`).
   - Serialized async write queue prevents race conditions during concurrent taps.
   - Zero native binaries; works immediately on Windows and over home Wi-Fi (`npm run dev`).
2. **Cloud: `SupabaseStore` (`supabase-store.ts`)**
   - Automatically selected when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are configured.
   - Pure `fetch` calls to Supabase PostgREST (`households` table from `supabase/schema.sql`).
   - Enables zero-ops free-tier hosting on Vercel with live sync at the supermarket.

## 4. API Routes (`src/app/api/`)

| Method & Route | Purpose |
| :--- | :--- |
| `POST /api/households` | Creates a new household with a 128-bit URL-safe token (`starterPack?: boolean`). |
| `GET /api/household/[token]` | Fetches full `HouseholdData` (404 if token does not exist). |
| `PATCH /api/household/[token]` | Updates household name or loads starter pack when empty. |
| `POST /api/household/[token]/items` | Adds a validated item and returns updated `HouseholdData`. |
| `PATCH /api/household/[token]/items/[id]` | Updates item fields (or restores an Undo snapshot) and returns updated `HouseholdData`. |
| `DELETE /api/household/[token]/items/[id]` | Deletes an item and returns updated `HouseholdData`. |
| `POST /api/household/[token]/rooms` | Adds a custom room and returns updated `HouseholdData`. |
| `POST /api/household/[token]/rotate` | Rotates the private token, invalidating the old link immediately. |

## 5. Offline-First Optimistic Client Sync

`src/lib/client/useHousehold.ts` manages client state:
- Reads instantly from `localStorage` (`homeshelf:cache:<token>`) so the app opens fast even on weak Wi-Fi.
- Applies stock taps optimistically in `< 16ms` before the network responds.
- Queues failed/offline mutations in `localStorage` and flushes them automatically on `online`, window `focus`, and every 4 seconds.
- Provides a 5-second **Undo Toast** storing the exact previous item snapshot, plus an optional **`+1`** bump for count restocks.

## 6. Localization (`src/lib/i18n/`)

- `translations.ts`: Strongly-typed `en` and `vi` dictionaries (`MESSAGES`), localized labels for all 16 household icons, default room/item display translation (preserving any custom or renamed entries), and natural quantity formatting (English pluralization vs. Vietnamese non-plural units).
- `LocaleProvider.tsx`: React context storing the per-device preference in `localStorage` (`homeshelf:locale`), auto-detecting `navigator.language` on first visit, and syncing `<html lang>`.
- Both `Fraunces` and `Plus_Jakarta_Sans` load `["latin", "vietnamese"]` subsets so diacritics render cleanly.

## 6b. Theming & Dark Mode (`src/lib/theme/`, `mobile/src/theme/`)

- **Web (`ThemeProvider.tsx`, `src/app/globals.css`, `src/app/layout.tsx`):** CSS custom properties (`--hs-*`) are defined on `:root` and overridden under `html[data-theme="dark"]`, mapped through Tailwind v4 `@theme inline` via `var(--hs-*)`. A synchronous inline script in `<head>` applies the stored `homeshelf:theme` (or `prefers-color-scheme`) before first paint and updates `<meta name="theme-color">`.
- **Mobile (`mobile/src/theme/tokens.ts`, `ThemeContext.tsx`):** Exports `LIGHT_COLORS` and `DARK_COLORS` (`ThemeColors`), persists explicit preference in `AsyncStorage` (`homeshelf:theme`), follows `Appearance` changes when unset, and updates `StatusBar` style automatically. All components derive `StyleSheet` via `useMemo(() => createStyles(colors), [colors])`.
- **Shared Controls:** `ThemeToggle` (`44x44px` custom SVG `SunIcon`/`MoonIcon`, localized EN/VI `aria-label`) sits beside `LanguageToggle` on every top bar. Household SVG icons sit on `iconTile` surfaces and QR code wrappers stay `#FFFFFF`.

## 6c. Shopping Cart, Notes, Store Tags, Search & Attribution (`M11`)

- **Optional Item Fields:** `buyNote?: string`, `shopTag?: "supermarket" | "pharmacy" | "online" | "market"`, and server-stamped `updatedByName?: string`.
- **Atomic Batch Restock API:** `POST /api/homes/[id]/items/batch` updates multiple items inside a single `db.saveHousehold(...)` write with member/owner RBAC and stamps `updatedByName`, backing both **Finish Shopping** and 5-second multi-item **Undo**.
- **Pure Helpers (`src/lib/domain/stock.ts`, `mobile/src/domain/stock.ts`):** `formatRelativeTime`, accent-insensitive `matchesItemSearch` (including Vietnamese diacritics and `đ`/`Đ`), and `formatShoppingListText` (plain text with zero em dashes).
- **Progressive Disclosure:** Search bar appears on `At Home` only when `items.length >= 10`; store filter chips appear on `To Buy` only when at least one buy item carries a `shopTag`.

## 7. Native Mobile App (`mobile/`)

- Standalone Expo / React Native TypeScript app isolated from the Next.js root build (`tsconfig.json` excludes `mobile/`).
- **Offline-first store (`mobile/src/store/useHouseholdStore.ts`):** Persists household data immediately in `AsyncStorage` so the app works on first launch with zero backend required.
- **Optional live sync:** Users can paste any Home Shelf share link (`http://<PC-IP>:4820/h/<token>` or Vercel URL) to enable queued mutations, background pull every 5 seconds, and QR/link sharing via `react-native-svg` + `qrcode`.
- **Native polish:** `expo-haptics` tactile feedback, `expo-image-picker` camera/gallery photo capture, `expo-clipboard` + native `Share` sheet, safe-area insets, and full `EN / VI` localization mirroring the web app.

## 8. Neon Postgres, Auth, RBAC & Invitations (`src/lib/auth/`, `src/lib/db/`)

- **Database:** Vercel Neon Postgres (`home-shelf-db`) via `@neondatabase/serverless` (`db/neon-schema.sql`, also auto-created idempotently on first request).
- **Tables:** `users`, `sessions`, `households_v2`, `household_members` (`owner` | `member`), `household_invitations` (8-char code, optional email lock, expiry, revoke).
- **Authentication:** `scrypt` per-user salted password hashes with `timingSafeEqual`; opaque 32-byte session tokens stored as SHA-256 hashes; accepts either `httpOnly` cookie (`hs_session` for web) or `Authorization: Bearer <token>` (for Android APK).
- **Google OAuth 2.0 (Dual-Mode):** `/api/auth/providers`, `/api/auth/google/start`, `/api/auth/google/callback`, and `/api/auth/google/exchange`. Priority 1 uses direct Google OAuth (`GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`). Priority 2 automatically bridges through Neon Auth's built-in shared Google OAuth (`NEON_AUTH_BASE_URL` via `/sign-in/social` and `/get-session?neon_auth_session_verifier=...`) when direct credentials are unset, storing the challenge cookie in `hs_neon_challenge`. Web uses an `httpOnly` session cookie redirect; Android opens the system browser via `expo-web-browser` and exchanges a 60-second single-use hashed code (`oauth_exchange_codes`) protected by DB-backed single-use CSRF `oauth_states`. Verified emails automatically link to existing accounts.
- **Authorization (RBAC):** Only household members can read/update items or rooms; only `owner` can create/revoke invitations, rename the home, or change/remove other members (last owner cannot be demoted or removed).
- **Dual-platform Sync:** Both `https://home-shelf-psi.vercel.app` and `HomeShelf-android.apk` point to the same Neon-backed API with optimistic caching, offline mutation queue, and 4-5s polling.

## 9. Privacy & Security

- Household access uses a 128-bit cryptographically random `base64url` token (`crypto.randomBytes(16)`).
- Pages emit `robots: noindex, nofollow` so private links are not indexed by search engines.
- `Reset Private Link` in the Share sheet rotates the token and invalidates the old URL with `404`.
- Supabase table enables Row Level Security (RLS) so only the server-side API route with the service-role key can read or write records.
