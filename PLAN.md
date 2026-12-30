# Home Shelf: Implementation Plan

- **Status:** `COMPLETED (v1.0)`
- **Last Updated:** 2026-12-27

## Milestones

### M0: Docs Lock & Agentic Workflow
- [x] Initialize git repository and `.gitignore`
- [x] Lock `DESIGN.md` v1.0 (directives `D1-D8`, Warm Linen visual system, `DL-01` to `DL-12`)
- [x] Create `AGENTS.md` (docs-first workflow, guardrails, single verification gate)
- [x] Create `ARCHITECTURE.md` (domain model, storage adapters, API routes, offline sync)
- [x] Create `PLAN.md` and `VERIFICATION.md`

### M1: Scaffold & Configuration
- [x] Create `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`
- [x] Create `.env.example` and `supabase/schema.sql`
- [x] Install dependencies (`npm install`)

### M2: Domain Logic, Storage Adapters & API Routes
- [x] Implement `src/lib/domain/types.ts`, `stock.ts`, `validation.ts`
- [x] Implement `src/lib/storage/types.ts`, `local-store.ts`, `supabase-store.ts`, `index.ts`
- [x] Implement API routes under `src/app/api/`
- [x] Write and pass `src/lib/domain/stock.test.ts` and `src/lib/storage/local-store.test.ts`

### M3: Mobile-First Tactile UI & PWA
- [x] Create `public/manifest.webmanifest`, `public/icon-192.svg`, `public/icon-512.svg`, `public/sw.js`
- [x] Configure `src/app/globals.css` and `src/app/layout.tsx` (`Fraunces` + `Plus Jakarta Sans`, no zoom lock, `robots: noindex`)
- [x] Create `src/components/icons/HouseholdIcons.tsx` (16 custom duotone household SVG icons + UI icons)
- [x] Create `src/lib/client/imageCompress.ts` and `src/lib/client/useHousehold.ts`
- [x] Build `WelcomeScreen`, `ItemCard`, `ToBuyView`, `ItemEditorSheet`, `ShareSheet`, `UndoToast`, `HouseholdApp`
- [x] Wire `src/app/page.tsx` and `src/app/h/[token]/page.tsx`

### M4: Deterministic Verification & Live Smoke Test
- [x] Pass `npm run check` (`typecheck` + `test` + `build`)
- [x] Run isolated live HTTP/API lifecycle smoke test against production server (with temp `HOME_SHELF_DATA_DIR`)
- [x] Verify HTML accessibility basics (`lang="en"`, viewport, manifest, zero em dashes)
- [x] Record exact receipts in `VERIFICATION.md`

### M5: Ready to Use & Optional Cloud Deploy
- [x] Ready for local LAN Wi-Fi launch (`npm run dev` on port `4820`) and optional free Vercel + Supabase deploy (`supabase/schema.sql` + `.env.example`)
- [x] Verify clean git working tree (`.data/` ignored and spotless)

### M6: EN / VI Localization
- [x] Add `src/lib/i18n/translations.ts`, `LocaleProvider.tsx`, and `LanguageToggle.tsx`
- [x] Load `vietnamese` font subsets for `Fraunces` and `Plus_Jakarta_Sans`
- [x] Localize all screens, sheets, toasts, icons, default starter items/rooms, and quantity units
- [x] Add unit tests in `src/lib/i18n/translations.test.ts`
- [x] Re-verify with `npm run check` and update `VERIFICATION.md`

### M7: Native Mobile App (`mobile/`)
- [x] Scaffold Expo TypeScript app in `mobile/` and exclude from root `tsconfig.json`
- [x] Mirror domain model, EN/VI translations, and Warm Linen & Terracotta tokens
- [x] Build offline-first `AsyncStorage` store with optional live server sync + haptics
- [x] Build native screens & modals (16 SVG icons, `ItemCard`, `ToBuyView`, `ItemEditorModal` with camera/gallery, `ShareSyncModal` with vector QR, `UndoToast`, `WelcomeScreen`)
- [x] Pass mobile `npm run typecheck` and `npx expo export --platform android`
- [x] Confirm root web `npm run check` stays `PASS` and update `VERIFICATION.md`

### M8: Neon Postgres, Auth/RBAC, Invitations & Signed Android APK
- [x] Provision Neon Postgres (`home-shelf-db`) on Vercel and install `@neondatabase/serverless`
- [x] Implement `src/lib/auth/*`, `src/lib/db/*` (Neon + Local adapters), and `/api/auth/*`, `/api/me`, `/api/health`, `/api/homes/*`, `/api/invitations/*`
- [x] Write and pass `src/lib/auth/auth-db.test.ts` (22/22 root tests passing)
- [x] Update web UI (`AuthScreen`, `MembersInviteSheet`, `AuthenticatedHomeApp`, `/invite/[code]`)
- [x] Deploy production to `https://home-shelf-psi.vercel.app` and confirm `/api/health` returns `{"ok":true,"database":"neon"}`
- [x] Update mobile app (`useAuthHouseholdStore`, `AuthScreen`, `MembersInviteModal`) to sync with Neon
- [x] Finish Gradle release APK build (`C:\HomeInventory\HomeShelf-android.apk`) and verify signature

### M9: Google OAuth & GitHub Push
- [x] Extend Neon/Local DB schema with `google_sub`, `avatar_url`, `oauth_states`, `oauth_exchange_codes`
- [x] Implement Google OAuth helper & API routes (`providers`, `start`, `callback`, `exchange`)
- [x] Add Google Sign-In unit tests (`src/lib/auth/google.test.ts`)
- [x] Add `Continue with Google` UI to Web (`AuthScreen.tsx`) and Mobile (`AuthScreen.tsx` + `expo-web-browser`/`expo-linking`)
- [x] Wire dual-mode Google OAuth (Direct Google OAuth priority + Neon Auth Google OAuth bridge fallback)
- [x] Deploy to Vercel, push `main` to `https://github.com/ThangNguyenTan/home-inventory.git`, and rebuild signed Android APK (`22.28 MB`, verified v2)
- [x] Add `https://home-shelf-psi.vercel.app` to Neon Auth Trusted Domains in Neon Console (1-step external console action; zero redeploy needed)

### M10: Warm Espresso Dark Mode (Web & Mobile)
- [x] Add Warm Espresso CSS custom properties (`:root` + `html[data-theme="dark"]`), `ThemeProvider`, and anti-FOUC init script
- [x] Add `ThemeToggle`, `SunIcon`/`MoonIcon`, and EN/VI labels across Web and Mobile top bars
- [x] Migrate all Web and Mobile components to dynamic theme tokens (`inkInverse`, `scrim`, `iconTile`, `toastBg`/`toastInk`, white QR containers)
- [x] Verify `npm run check`, mobile `typecheck`, live Vercel HTML/CSS probe, and rebuilt signed Android APK (`22.28 MB`, verified v2)

### M11: Customer Shopping & Daily UX Upgrades (Web & Mobile)
- [x] Extend domain types, pure helpers (`formatRelativeTime`, `matchesItemSearch`, `formatShoppingListText`), and validation schemas
- [x] Add atomic `POST /api/homes/[id]/items/batch` endpoint and persist `buyNote`, `shopTag`, and `updatedByName`
- [x] Implement in-cart check-off + `Finish Shopping` batch restock, multi-item `Undo`, `Send List`, optional notes/store tags, conditional search (`>= 10` items), and calm attribution across Web & Mobile
- [x] Verify `npm run check` (`32/32`), mobile `typecheck`, live Neon batch smoke test, Vercel prod deploy, and signed Android APK (`22.30 MB`, verified v2)
