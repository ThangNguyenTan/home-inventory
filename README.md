# Home Shelf

A simple, child-friendly household essentials tracker synced across **Web (PWA)** and **Android** using **Neon Postgres**, **Google OAuth**, email/password accounts, role-based access (`Owner` / `Member`), and account invitations.

- **Live Web App:** https://home-shelf-psi.vercel.app
- **Design & Directives:** [DESIGN.md](DESIGN.md)
- **Architecture:** [ARCHITECTURE.md](ARCHITECTURE.md)
- **Implementation Plan:** [PLAN.md](PLAN.md)
- **Verification Receipts:** [VERIFICATION.md](VERIFICATION.md)

## Features

- **2-tab daily UX:** `At Home` (room filters + hybrid count/level cards) and `To Buy` (1-tap `Bought` auto-refill with `[+1]` and `Undo` toast).
- **Safe everyday mode:** `Edit`, `+ Add Item`, and `+ Add Room` stay hidden behind **Organize**.
- **EN / VI localization:** Instant per-device `EN / VI` toggle with natural Vietnamese labels, units, and font subsets.
- **Neon Postgres sync:** Web and Android share the same Postgres database with optimistic caching, offline queues, and 4-5s polling.
- **Auth, RBAC & Invitations:** Google OAuth 2.0 + email/password (`scrypt`), `Owner` vs. `Member` roles, 8-character invite codes (`XXXX-XXXX`), QR codes, and `/invite/<code>` links.

## Local Development

```powershell
# Web app (runs on http://localhost:4820)
npm install
npm run dev

# Verification gate (typecheck + tests + production build)
npm run check

# Native Android / Expo app
cd mobile
npm install
npx expo start
```

## Enable Google OAuth (Web & Android)

1. In Google Cloud Console, create an **OAuth 2.0 Client ID (Web application)**.
2. Add this Authorized Redirect URI:
   ```text
   https://home-shelf-psi.vercel.app/api/auth/google/callback
   ```
3. Add these Environment Variables in **Vercel Project Settings**:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `APP_URL=https://home-shelf-psi.vercel.app`
4. Redeploy on Vercel (`vercel deploy --prod`).
