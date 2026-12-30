# Home Shelf: Verification & Usability Checklist

- **Status:** `PASS (Web + Neon Auth/RBAC + Live Prod Google OAuth + Dark Mode + Shopping/Search Upgrades + Signed Android APK)`
- **Last Verified:** 2026-12-30

## 1. Automated Gate (`npm run check`)

| Check | Command | Status | Notes |
| :--- | :--- | :--- | :--- |
| TypeScript strict check | `npm run typecheck` | `PASS` | `tsc --noEmit` exited 0 with zero errors |
| Unit & storage tests | `npm run test` | `PASS` | `5 passed (5)`, `32 passed (32)` (`stock.test.ts`: 12, `translations.test.ts`: 6, `local-store.test.ts`: 3, `auth-db.test.ts`: 4, `google.test.ts`: 7) |
| Production build | `npm run build` | `PASS` | Next.js 15.5.31 clean build across all 30 routes (including `/api/homes/[id]/items/batch`) |
| Vercel production deployment | `vercel deploy --prod` | `PASS` | `READY`, aliased to `https://home-shelf-psi.vercel.app` (`dpl_uqaUzknLidJZa8Rj4JgM1UrKEjhM`) |
| Live batch restock + fields smoke | PowerShell API smoke against `https://home-shelf-psi.vercel.app` | `PASS` | `/api/health` `OK=True DB=neon`; unauth batch `401`; create persisted `buyNote='Oral-B waxed'`, `shopTag='pharmacy'`, `updatedByName='SmokeTester'`; atomic batch updated `flossQty=2`, `tpQty=4`, `tpNote='Colgate Total'`, `tpShop='supermarket'` |
| Live Dark Mode HTML/CSS probe | PowerShell check against `https://home-shelf-psi.vercel.app` | `PASS` | `200`, `themeInitScript=True`, `darkThemeColor=True`, `noEmDash=True`, CSS has `data-theme="dark"` and `--hs-canvas` |
| Live Neon Postgres E2E test | PowerShell API smoke against `https://home-shelf-psi.vercel.app` | `PASS` | `db=neon`, owner register, `401` unauth, invite `R64L-TK2X`, partner joins same home, `403` member invite blocked, cross-account Neon sync `syncedQty=5`, promote `owner`, revoke invite |
| Local live Neon Auth to Google redirect | `next start -p 3000` + PowerShell probes | `PASS` | `/api/auth/providers` `200 {"google":true,"mode":"neon"}`; web & mobile `/start` `307` to Neon Auth init URL with `hs_neon_challenge,hs_oauth_state`; Neon init `302` to `accounts.google.com`; evil mobile redirect `400` |
| Prod Google OAuth probe | PowerShell probes against `https://home-shelf-psi.vercel.app` | `PASS` | `/api/auth/providers` `200 {"google":true,"mode":"neon"}`; web & mobile `/start` `307` to Neon Auth init URL with `hs_neon_challenge,hs_oauth_state`; Neon init `302` to `accounts.google.com` |
| Mobile TypeScript check | `cd mobile; npm run typecheck` | `PASS` | `tsc --noEmit` exited 0 with zero errors; zero static `COLORS.` refs |
| Signed Android release APK | `gradlew.bat assembleRelease` (`arm64-v8a`) + `apksigner verify` | `PASS` | `C:\HomeInventory\HomeShelf-android.apk` (`22.3 MB`, APK Signature Scheme v2 `true`, 1 signer, rebuilt with M11 upgrades) |

## 2. Live HTTP & API Lifecycle Smoke Test

Executed against a fresh production server (`next start -p 3105 -H 127.0.0.1`) with an isolated temporary `HOME_SHELF_DATA_DIR` (cleaned up after test).

| Check | Status | Notes |
| :--- | :--- | :--- |
| `/` returns `200`, `<html lang="en">`, manifest, no `user-scalable=no`, zero em dashes | `PASS` | `lang=True manifest=True noZoomLock=True noEmDash=True` |
| `POST /api/households` creates starter household (8 items, 4 rooms, valid token) | `PASS` | `tokenLen=22 rooms=4 items=8` |
| `/h/<token>` returns `200` with proper metadata (`noindex, nofollow`) | `PASS` | `status=200 noindex=True` |
| Decrement count item to `0`, mark `Bought` refills to `3`, undo restores `1` | `PASS` | `zero=0 bought=3 undo=1` |
| Level item toggles `low` | `PASS` | `status=low` |
| Add custom room, add item, delete item | `PASS` | `rooms=5 afterAdd=9 afterDel=8` |
| `POST /api/household/[token]/rotate` invalidates old token (`404`) and serves new (`200`) | `PASS` | `oldStatus=404 newStatus=200` |

## 3. Source Hygiene Checks

| Check | Status | Notes |
| :--- | :--- | :--- |
| Zero em dashes (`—`) in `src/` | `PASS` | Verified via search (`0` matches) and unit test (`translations.test.ts`) |
| Zero em dashes (`—`) in `mobile/src/` | `PASS` | Verified via search (`0` matches) |
| Zero zoom lock (`user-scalable` / `maximumScale`) in `src/` | `PASS` | Verified via search (`0` matches) |

## 4. Design Directive Mapping (`DESIGN.md` D1-D8)

| ID | Directive | Verification Method | Status |
| :--- | :--- | :--- | :--- |
| **D1** | 2-Tap / 3-Second Daily Rule | Direct `-`/`+`, direct level buttons, 1-tap `Bought` | `PASS` (code-verified) |
| **D2** | Zero Typing for Daily Use | No keyboard needed on `At Home` or `To Buy` | `PASS` (code-verified) |
| **D3** | Visual-First Recognition | 16 custom household SVG icons + optional photo + semantic color/text badges | `PASS` (code-verified) |
| **D4** | Thumb-Zone & Fat-Finger Friendly | Primary controls `min-h-12` (`>= 48px`), `touch-action: manipulation` | `PASS` (code-verified) |
| **D5** | Closed Stock <-> To Buy Loop | Auto-listed when `Almost Out`/`Out`; `Bought` auto-refills | `PASS` (unit + live API) |
| **D6** | Forgiving, Zero-Anxiety | 5s `Undo` toast + `[+1]` bump; stable order on tap; `Edit` hidden in Everyday Mode | `PASS` (code-verified + API undo) |
| **D7** | Plain Human Language | Zero jargon words; zero em dashes in UI copy | `PASS` (search verified) |
| **D8** | App-Like PWA & Frictionless Access | Manifest, service worker, icons, local QR code, optimistic offline queue | `PASS` (manifest + build verified) |

## 5. Manual Phone-in-Hand Checks (For Owner After Launch)

| Check | Status | Notes |
| :--- | :--- | :--- |
| Open on iOS Safari / Android Chrome over home Wi-Fi and Add to Home Screen | `MANUAL_CHECK` | Requires physical phone |
| Partner scans QR code and taps an item; verify live update on second phone | `MANUAL_CHECK` | Requires two phones |
| Optional: Connect Supabase env vars and deploy to Vercel for supermarket sync | `MANUAL_CHECK` | Optional cloud step |
