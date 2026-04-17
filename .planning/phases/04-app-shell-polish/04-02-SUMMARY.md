---
plan: 04-02
phase: 04-app-shell-polish
status: complete
wave: 2
completed: 2026-04-17
---

# Summary: Deployment Config & Visual Verification

## What Was Built

Added SPA deployment configs for Vercel and Netlify, ran production build verification, and completed human visual QA with UI polish changes.

## Key Files

### Created
- `vercel.json` — SPA rewrite rule (`/(.*) → /index.html`) for Vercel static hosting
- `netlify.toml` — SPA redirect rule (`/* → /index.html`, status 200) for Netlify

### Modified (visual polish from QA feedback)
- `src/components/shell/TabNav.tsx` — Centered pill nav (`fixed top-4 left-1/2 -translate-x-1/2`), `rounded-2xl`, glassmorphism (`bg-white/10 backdrop-blur-md border border-white/20`), active tab uses `bg-white/20` highlight
- `src/components/shell/AppShell.tsx` — Background changed to `#2e2e2e` (solid dark), map tab now split layout: 288px `RestaurantList` sidebar + map fills remainder
- `src/components/map/MapView.tsx` — Tier-colored `L.divIcon` markers (S=coral … F=cyan, grey=unranked), imports `TIER_STYLES` and `rankings` from context

## Decisions Made

- Nominatim geocoding + manual restaurant addition captured as backlog item 999.1 (needs dedicated phase)
- Purple gradient replaced with `#2e2e2e` per user preference
- Sidebar restored to map tab — was present in Phase 2 but not wired into AppShell initially

## Verification

- `npm run build` exits 0, `dist/index.html` + JS/CSS bundles present
- Human approved: tab nav, no grey tiles, glassmorphism, sidebar visible, tier colors, dark background
- `npx tsc --noEmit` exits 0

## Self-Check: PASSED
