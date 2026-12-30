# Home Shelf: Design Directives & Brainstorming Spec

- **Status:** `LOCKED v1.0`
- **Last Updated:** 2026-12-27
- **Build Gate:** Open. Implementation follows `ARCHITECTURE.md` and `PLAN.md`, verified via `VERIFICATION.md`.

---

## 1. North Star & Problem Statement

Keep track of everyday household consumables (toothpaste, napkins, facial tissues, toothbrushes, etc.) so the household always knows what is in stock and never unexpectedly runs out.

**The Core Challenge:** Most home inventory apps fail within two weeks, not because checking stock is hard, but because **updating stock feels like data entry**. If logging "we just opened the last box of tissues" takes more than a couple of seconds or requires thinking like a spreadsheet, non-technical household members will stop using it.

**The Usability Bar ("Child-Simple / Non-Tech Partner Test"):**
> If someone who dislikes tech, or a 6-year-old, picks up the phone with wet hands in the bathroom, they must immediately understand what is running low and update an item in 1-2 taps without typing, reading instructions, or fearing they will break something.

---

## 2. Target Users & Core Moments

### Personas
1. **Everyday User (Primary UX Benchmark: non-tech partner / anyone in the house)**
   - Uses the app for 95% of interactions: glancing at stock, tapping "used one" or "almost out", checking what to buy.
   - Wants zero clutter, zero settings, zero typing, big visual cues, and complete safety against mistakes.
2. **Household Organizer (Secondary Mode: app owner)**
   - Uses setup controls for 5% of interactions: adding new household items, grouping by room, tuning low-stock points, uploading photos or picking icons.
   - Setup and edit controls stay tucked behind the `Organize` toggle so they never clutter Everyday Mode.

### The 3 Real-World Moments
1. **At Home (Consumption):** Grabbing the last spare toothpaste or tissue box requires a 1-2 tap update in under 3 seconds.
2. **Before / At the Store (Checking & Shopping):** Seeing everything that is Almost Out or Out in one clean buy list, then tapping `Bought` to check it off.
3. **Unpacking Groceries (Restocking):** Tapping `Bought` automatically refills home stock with zero double-entry.

---

## 3. Non-Negotiable Design Directives (The Constitution)

Every screen, interaction, and technical decision must pass these measurable directives:

| ID | Directive | Measurable Acceptance Criteria |
| :--- | :--- | :--- |
| **D1** | **2-Tap / 3-Second Daily Rule** | Marking an item as used, low, out, or restocked takes `<= 2` taps and `<= 3` seconds from opening the app. |
| **D2** | **Zero Typing for Daily Use** | Everyday stock updates and shopping check-offs never open the mobile keyboard. |
| **D3** | **Visual-First, Child-Simple Recognition** | Every item is recognizable in `< 1` second via an unmistakable custom icon or real photo + short plain name + traffic-light state (`Plenty` / `Almost Out` / `Out`). |
| **D4** | **Thumb-Zone & Fat-Finger Friendly** | Mobile-first portrait layout; primary tap targets are `>= 48x48px` with generous spacing and `touch-action: manipulation` to prevent accidental double-tap zoom. |
| **D5** | **Closed Stock <-> Shopping Loop** | Items that become `Almost Out` or `Out` automatically appear on `To Buy`; tapping `Bought` automatically restocks them with zero duplicate tracking. |
| **D6** | **Forgiving, Zero-Anxiety Interactions** | No scary "Are you sure?" popups for everyday taps. Every stock change shows an instant `Undo` toast (5s) so nothing feels breakable. Items never jump order on tap. |
| **D7** | **Plain Human Language (Zero Jargon)** | Ban technical words in UI (`Inventory`, `SKU`, `Par Level`, `Threshold`, `Sync`, `CRUD`). Use everyday words (`At Home`, `To Buy`, `Plenty`, `Almost Out`, `Out`, `Bought`, `Organize`). |
| **D8** | **App-Like Mobile Feel & Frictionless Access** | Installable PWA (home-screen icon, full-screen standalone feel), instant optimistic taps even on weak bathroom or supermarket Wi-Fi, and no recurring login walls. |

---

## 4. Visual System & Screen Blueprint

> Design Read: Warm, tactile household utility app for a non-technical couple, in a calm Warm Linen & Terracotta language, dial `ENERGY 2 / RHYTHM 2 / MOTION 2`.

### Color Tokens

| Role | Token Name | Hex | Rationale (`R-31`) |
| :--- | :--- | :--- | :--- |
| Canvas | `--color-canvas` | `#FBF8F3` | Warm oat linen avoids harsh sterile white and feels like a calm home object. |
| Card Surface | `--color-card` | `#FFFFFF` | Crisp lift off linen canvas makes each item card immediately scannable. |
| Border | `--color-border` | `#E9E2D8` | Soft warm stone hairline groups items cleanly without nested box clutter. |
| Ink Primary | `--color-ink` | `#231F1C` | Warm espresso black gives strong WCAG AA+ contrast (`> 13:1` on card/canvas). |
| Ink Muted | `--color-ink-muted` | `#6B6259` | Legible secondary copy (`> 5.4:1` on white/canvas) for room names and hints. |
| Brand Accent | `--color-accent` | `#C85A32` | Warm terracotta reserved for key moments (`Bought`, active tab, primary CTA). |
| Accent Hover | `--color-accent-hover` | `#AE4A26` | Darker terracotta feedback on press/hover. |
| Plenty | `bg / border / ink / dot` | `#EBF5EE / #B8DFC5 / #1F603B / #2B8A52` | Clear green semantic state with dark legible ink (`> 6:1` contrast). |
| Almost Out | `bg / border / ink / dot` | `#FFF5E0 / #F0CF85 / #875007 / #D98212` | Warm amber warns without panic (`> 5.5:1` contrast). |
| Out | `bg / border / ink / dot` | `#FDECEB / #F2B4AE / #9B251B / #D63B2F` | Clear red urgency state for missing essentials (`> 6:1` contrast). |

**Warm Espresso Dark Mode (`html[data-theme="dark"]` / `DARK_COLORS`):**
- Canvas `#151210`, Card `#211D1A`, Border `#342E29`, Border Strong `#4A423B`, Ink `#F4EFEA`, Ink Muted `#B2A79C`, Ink Inverse `#151210`, Accent `#C85A32` (hover `#DF6F45`, soft `#35231B`).
- Semantic states: Plenty `#172B1F / #2B573C / #8CE0AD / #3EB46D`, Almost Out `#2E2312 / #664C1E / #F5C96B / #E89B24`, Out `#331917 / #6E2F2A / #F8A199 / #EB5B4E`.
- Icon tile backing `#DDD4C8` keeps dark-stroked household duotone SVGs crisp; QR code containers stay pure `#FFFFFF` with `#231F1C` modules for reliable scanning; toast bar `#2E2824 / #F4EFEA`; scrim `rgba(0, 0, 0, 0.68)`.

### Typography & Motion Rationale (`R-31`)
- **Display Font (`Fraunces`):** Warm, friendly editorial serif gives the `Home Shelf` wordmark and sheet headings unmistakable domestic character instead of generic tech sans.
- **Body & UI Font (`Plus Jakarta Sans`):** Clear geometric proportions and tabular numbers (`tabular-nums`) keep counts and buttons effortlessly readable at arm's length.
- **Custom Duotone SVG Icons:** 16 hand-crafted household icons (toothpaste, tissues, napkins, toothbrushes, etc.) give immediate `< 1s` recognition without relying on emoji or generic sparkle icons.
- **Layout:** Single-column mobile-first shell (`max-w-lg mx-auto`) with 2-tab bottom nav (`At Home` / `To Buy`), stable card positions on tap, and zero nested card-in-card boxes.
- **Motion:** Tactile button press scale feedback and smooth bottom-sheet slide transitions; zero endless loops; respects `prefers-reduced-motion: reduce`.
- **Copywriting Rule (`R-02`):** Zero em dashes (`—`) anywhere in rendered UI copy. Use commas, periods, or colons.

### Confirmed Product Concepts
- **Room-First Mental Model:** Organize by where items physically live (`Bathroom`, `Kitchen`, `Bedroom`, `Laundry`, plus custom rooms).
- **2-Tab Mobile Navigation:** `At Home` (room chips + calm item cards) and `To Buy` (auto-populated from `Almost Out` and `Out`).
- **Hybrid Stock Representation (`DL-04`):** Count items (`-` / `+` + auto-status) or Level items (1-tap `Plenty` / `Almost Out` / `Out`).
- **Everyday vs. Organize Mode (`DL-11`):** `Edit` and `+ Add Item` stay hidden behind the `Organize` header toggle so everyday users cannot accidentally edit or delete items.
- **Household Sharing & Access (`DL-05`):** Private high-entropy URL + local SVG QR code. Scan once, add to home screen, stay signed in with zero passwords. Organizer settings include `Reset Private Link`.
- **Restocking Flow (`DL-06`):** Tapping `Bought` immediately refills the item (`Level` -> `Plenty`; `Count` -> `max(quantity + 1, restockTarget)`) and shows a 5-second toast with `[+1]` (for count items) and `[Undo]`.
- **Item Visuals (`DL-07`):** Curated built-in household SVG icons by default + optional real camera photo per item (client-compressed to `240x240` JPEG).
- **Reminders / Alerts (`DL-08`):** Pull-only in v1 with a calm top summary banner (`"X items to buy"`) jumping straight to `To Buy`.

---

## 5. Non-Functional Requirements

| Area | Target |
| :--- | :--- |
| **Scale** | 1 household, 2-5 users, 20-150 tracked consumables. |
| **Performance** | Initial mobile load `< 1.5s`; optimistic stock tap visual response `< 100ms`. |
| **Sync & Reliability** | Optimistic `localStorage` cache + offline mutation queue; auto-syncs on reconnect, focus, and every 4 seconds across phones. |
| **Privacy & Security** | Private 128-bit URL-safe token (`noindex, nofollow`), rotatable anytime; no sensitive financial/PII data. |
| **Hosting & Storage** | Default `LocalFileStore` (atomic JSON file for instant Windows/LAN use) + pluggable `SupabaseStore` REST adapter for zero-ops free-tier cloud sync on Vercel. |
| **Devices** | Modern iOS Safari & Android Chrome (mobile-first), gracefully usable on desktop. |

---

## 6. Explicit Non-Goals for v1 (YAGNI Guardrails)

- Barcode / UPC scanning or product databases
- Receipt scanning / OCR / price tracking / budgeting
- Expiration date management
- Multi-household SaaS, public profiles, or role matrices
- Push notification spam
- Physical NFC / QR cabinet stickers (v2 candidate)

---

## 7. Open Questions

All v1 open questions are resolved and recorded in Section 8.

---

## 8. Decision Log

| ID | Date | Decision | Alternatives Considered | Rationale | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DL-01** | 2026-12-27 | Mobile-first web app (PWA) rather than native-only iOS/Android app | Native Swift/Kotlin, React Native/Expo | Zero app-store friction; works identically on both partners' phones via browser/home-screen icon. | `Confirmed` |
| **DL-02** | 2026-12-27 | Optimize daily UX for non-technical partner / child-level simplicity | Feature-rich inventory manager (Grocy-style) | Adoption by a non-tech household member is the #1 success metric; complexity kills daily logging. | `Confirmed` |
| **DL-03** | 2026-12-27 | Track all design directives and plans in versioned Markdown files | Ad-hoc chat notes | Keeps decisions measurable, reviewable, and prevents scope drift. | `Confirmed` |
| **DL-04** | 2026-12-27 | Hybrid per-item stock model (`count` + auto-status OR `Plenty / Almost Out / Out`) | Pure traffic-light only; Exact count only | Matches real-world household mental models without forcing users to count loose items. | `Confirmed` |
| **DL-05** | 2026-12-27 | Private cloud link + QR code for household join & live sync (zero passwords) | Link + 4-digit PIN; Home Wi-Fi only; Accounts | Removes login friction while ensuring live sync between home and supermarket. | `Confirmed` |
| **DL-06** | 2026-12-27 | 1-tap smart auto-refill when marking `Bought` (with `[+1]` and `[Undo]` toast) | Modal quantity prompt every time | Preserves the `<= 2` tap / `<= 3` second rule at the store and eliminates double-entry. | `Confirmed` |
| **DL-07** | 2026-12-27 | Curated built-in household SVG icons by default + optional real camera photo | Icons only; Required photos | Fast setup and calm visual consistency out of the box, with exact brand matching when needed. | `Confirmed` |
| **DL-08** | 2026-12-27 | Pull-only status checking in v1 (calm `"X items to buy"` banner, no push spam) | Web Push alerts; Email digests | Avoids notification fatigue and iOS Safari push friction while keeping v1 lean. | `Confirmed` |
| **DL-09** | 2026-12-27 | Zero/low-cost managed cloud hosting ready (Vercel + Supabase optional) | Home server only | Enables reliable sync away from home with zero ongoing maintenance. | `Confirmed` |
| **DL-10** | 2026-12-27 | App named **Home Shelf**; Warm Linen & Terracotta palette; `Fraunces` + `Plus Jakarta Sans`; custom SVG icons | Generic blue/purple SaaS UI; emoji icons | Distinctive domestic warmth, strong WCAG contrast, and unmistakable visual recognition. | `Confirmed` |
| **DL-11** | 2026-12-27 | Default Everyday Mode hides `Edit`/`+ Add`; stable card order on tap | Always-visible edit/delete controls; Auto-resorting cards | Prevents accidental edits by non-tech users and prevents cards from jumping under the thumb. | `Confirmed` |
| **DL-12** | 2026-12-27 | Next.js 15 App Router + Tailwind v4 PWA with `LocalFileStore` default + `SupabaseStore` adapter | SQLite native binary; Firebase SDK | Works immediately out of the box on Windows/LAN with zero native build pain, and deploys cleanly to Vercel + Supabase. | `Confirmed` |
| **DL-13** | 2026-12-27 | Bilingual EN / VI localization with per-device toggle, browser auto-detect, and Vietnamese font subsets | English-only UI; Server-side URL prefixes | Lets each partner use the app in their preferred language (`EN` or `VI`) with natural household wording and zero extra routing friction. | `Confirmed` |
| **DL-14** | 2026-12-30 | Native Expo / React Native mobile app under `mobile/` (offline-first `AsyncStorage` + optional live server sync) | WebView wrapper only | Delivers a real native mobile app with haptics, camera/library photo picking, vector QR sharing, instant offline startup, and optional sync with the web/Vercel server. | `Confirmed` |
| **DL-15** | 2026-12-30 | Neon Postgres (`home-shelf-db`) + scrypt Auth, RBAC (`owner`/`member`), and Invitation codes/QR/links shared by Web & Android APK | Local-only tokens; No accounts | Ensures web (`https://home-shelf-psi.vercel.app`) and the installable Android APK sync reliably in real time with proper account authentication and invitation controls. | `Confirmed` |
| **DL-16** | 2026-12-30 | Google OAuth 2.0 across Web and Android APK using system browser + single-use mobile exchange code | WebView login; Native-only Google SDK | Works identically across Web and Android with verified email linking, invite-code pass-through, and zero insecure WebView credentials. | `Confirmed` |
| **DL-17** | 2026-12-30 | Warm Espresso Dark Mode across Web and Android with per-device toggle (`homeshelf:theme`), OS default detection, anti-FOUC init script, warm stone icon tiles, and always-white QR containers | Light mode only; Pure `#000000` dark theme | Matches Warm Linen character in low light (bathroom/bedroom at night) without hurting SVG legibility or QR scan reliability. | `Confirmed` |
| **DL-18** | 2026-12-30 | Customer-focused shopping & daily UX upgrades (`in-cart` check-off + `Finish Shopping` atomic batch restock, one-tap `Send List`, optional `buyNote`, optional `shopTag` with conditional filters, conditional search bar at `>= 10` items, calm `updatedByName` attribution) | Always-visible search/store clutter; Push spam; Native AppWidget | Cuts friction at the store and between partners while keeping Everyday Mode minimal and skipping notification spam (`DL-08`). | `Confirmed` |

---

## 9. Document & Plan Tracking Index

| Document | Purpose | Status | Exit Criteria |
| :--- | :--- | :--- | :--- |
| `AGENTS.md` | Agentic workflow, guardrails, and verification rules | `Active v1.0` | Enforced on every change |
| `DESIGN.md` | Product vision, UX directives (`D1-D8`), visual system, Decision Log | `Locked v1.0` | Updated whenever UX/design decisions change |
| `ARCHITECTURE.md` | Tech stack, data model, API routes, storage adapters, offline sync | `Locked v1.0` | Updated whenever architecture changes |
| `PLAN.md` | Phased, measurable implementation checklist (`M0-M5`) | `Active` | All milestones checked `[x]` with passing checks |
| `VERIFICATION.md` | Directive mapping, test results, live HTTP/API smoke receipts | `Active` | Updated with fresh receipts after every build |
