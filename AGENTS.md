# Home Shelf: Agentic Workflow & Engineering Rules

This repository uses a docs-first agentic workflow. Every change must keep design intent, architecture, plan checkboxes, and verification receipts in sync.

## 1. The 5-Stage Loop

1. **DESIGN (`DESIGN.md`)**: Check directives `D1-D8` and the Decision Log before changing UX, copy, icons, or layout. Record new product/design decisions as `DL-XX`.
2. **ARCHITECTURE (`ARCHITECTURE.md`)**: Keep domain logic, storage adapters, API contracts, and offline sync boundaries clean.
3. **PLAN (`PLAN.md`)**: Track work as small checkable milestones (`[ ]` -> `[x]`).
4. **BUILD (`src/`, `public/`)**: Make minimal, surgical edits. Never leave dead controls, placeholder handlers, or unused code.
5. **VERIFY (`VERIFICATION.md`)**: Run the single gate command below and record honest, measured results.

## 2. Single Verification Gate

```powershell
npm run check
```

Runs `npm run typecheck` (`tsc --noEmit`), `npm run test` (`vitest run`), and `npm run build` (`next build`).

Any edit after a passing check resets status back to `NOT_VERIFIED` until `npm run check` passes again.

## 3. Non-Negotiable UX & Quality Guardrails

- **Child-Simple Daily UX (`D1-D8`)**: Daily updates take `<= 2` taps, zero typing, `>= 48px` tap targets, and `touch-action: manipulation`.
- **No Jargon**: Never show words like `Inventory`, `SKU`, `Par Level`, `Threshold`, `Sync`, or `CRUD` in user-facing UI.
- **No Em Dashes (`R-02`)**: Do not use the em dash character (`—`) in rendered UI copy. Use commas, periods, or colons.
- **No Decorative Emoji**: Use the custom SVG icon library in `src/components/icons/HouseholdIcons.tsx`.
- **Real States Only**: Every async screen handles loading, empty (with clear cause + action), and error (with retry). No placebo buttons.
- **Everyday Mode Safety**: Keep `Edit`, `+ Add Item`, and destructive actions inside `Organize` mode so non-tech users cannot break anything during daily taps.
- **Stable Card Order**: Updating stock status must not immediately reorder cards out from under the user's thumb.
- **Accessible Semantics**: Native `<button>` / `<a href>`, visible `<label>`, `aria-label` on icon-only controls, `:focus-visible` outlines, `prefers-reduced-motion: reduce`.

## 4. Storage & Secret Hygiene

- Never commit `.data/`, `.env`, or `.env.local` (private household tokens and Supabase keys live there).
- Smoke tests must point `HOME_SHELF_DATA_DIR` to a temporary directory so `.data/` stays clean.
