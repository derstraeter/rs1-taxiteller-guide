---
phase: 01-foundation
plan: 02
subsystem: data-layer
tags: [typescript, types, localstroage, leaflet, context, hooks, react]
dependency_graph:
  requires:
    - 01-01 (Vite scaffold, src/ folder structure, all deps installed)
  provides:
    - TypeScript types: Restaurant, Coordinates, Tier, UserRankings, StoredRankings, AppState, AppAction
    - RESTAURANTS array (12 entries, west-to-east) and TIERS array
    - useLocalStorage generic hook
    - useRankings hook with schema-versioned LocalStorage persistence
    - AppContextProvider with useReducer + useRankings
    - useAppState hook for consuming context
    - Leaflet marker icon fix in main.tsx
    - Correct CSS import order (leaflet.css -> index.css -> glass.css)
  affects:
    - Phase 2 (can import types, RESTAURANTS, useAppState)
    - Phase 3 (can import UserRankings, useAppState, setRankings, resetRankings)
    - Phase 4 (AppContextProvider already wired in App.tsx)
tech_stack:
  added: []
  patterns:
    - useReducer for selectedId state
    - Custom hook composition (useRankings wraps useLocalStorage)
    - Schema-versioned LocalStorage (version field, try/catch, stale-data discard)
    - Vite static asset imports for Leaflet icon fix (hashed URLs)
    - CSS import order: leaflet.css before Tailwind reset
key_files:
  created:
    - src/types/index.ts
    - src/data/restaurants.ts
    - src/hooks/useLocalStorage.ts
    - src/hooks/useRankings.ts
    - src/context/AppContext.tsx
  modified:
    - src/main.tsx
    - src/App.tsx
decisions:
  - "AppReducer manages only selectedId; rankings managed separately by useRankings (separation of concerns)"
  - "loadInitialValue() reads LocalStorage directly before useLocalStorage sees it to enforce schema version check on every load"
  - "RESTAURANTS array sorted west-to-east by longitude for RS1 route polyline in Phase 2"
metrics:
  duration: 2 minutes
  completed: 2026-04-14
  tasks_completed: 2
  files_created: 5
  files_modified: 2
---

# Phase 1 Plan 2: Data Layer, Types, State, and Leaflet Fix — Summary

**One-liner:** TypeScript types, 12-restaurant data, schema-versioned LocalStorage hooks, AppContextProvider with useReducer, and Vite-compatible Leaflet marker icon fix.

## What Was Built

**Task 1 — Types and data:**
- `src/types/index.ts`: All shared types under strict TypeScript — `Restaurant`, `Coordinates`, `Tier` (union: S/A/B/C/D/E/F), `UserRankings` (arrays per tier per D-01), `StoredRankings` (schema wrapper per Pitfall 8), `AppState`, `AppAction` (SELECT, SET_RANKINGS, RESET_RANKINGS)
- `src/data/restaurants.ts`: `RESTAURANTS` array with all 12 entries sorted west-to-east (Moers lon 6.64 → Hamm lon 7.82), `TIERS` constant array

**Task 2 — Hooks, context, Leaflet fix:**
- `src/hooks/useLocalStorage.ts`: Generic typed `useLocalStorage<T>` hook with `useState` lazy initializer and `useCallback`-wrapped setter; try/catch around all LocalStorage operations
- `src/hooks/useRankings.ts`: Schema-versioned wrapper around `useLocalStorage`; `loadInitialValue()` validates version `"v1"` before state initialization; stale/corrupt data cleared and replaced with `createDefaultRankings()` (all 12 IDs in `unranked` per D-02)
- `src/context/AppContext.tsx`: `AppContextProvider` combining `useReducer` (selectedId only, per D-04) with `useRankings` (persisted rankings); `useAppState()` hook throws if used outside provider
- `src/main.tsx`: Leaflet icon fix via Vite static asset imports (`marker-icon.png`, `marker-icon-2x.png`, `marker-shadow.png`) applied before any React component import; CSS order: `leaflet/dist/leaflet.css` → `./index.css` → `./styles/glass.css`
- `src/App.tsx`: Content wrapped in `AppContextProvider`

## Verification Results

| Check | Result |
|-------|--------|
| `npx tsc --noEmit` | PASS — 0 errors |
| `npm run build` | PASS — 42 modules transformed, 980ms |
| 12 restaurant entries in data file | PASS |
| Leaflet icon fix present in main.tsx | PASS — `L.Icon.Default.mergeOptions` at line 11 |
| leaflet.css imported before index.css | PASS |
| glass.css imported in main.tsx | PASS |
| SCHEMA_VERSION = "v1" in useRankings | PASS |
| AppContextProvider in App.tsx | PASS |

## LocalStorage Persistence

- **Key:** `rs1-taxiteller-rankings`
- **Schema version:** `"v1"`
- **Default state:** All 12 restaurant IDs in `unranked` array, all tier arrays empty
- **Schema mismatch handling:** Stale data removed, fresh defaults generated
- **Corrupt JSON handling:** try/catch clears key and falls back to defaults

## Threat Model Compliance

| Threat | Disposition | Implementation |
|--------|-------------|----------------|
| T-01-04: LocalStorage tamper/corruption | mitigate | Schema version check + JSON.parse try/catch in loadInitialValue() |
| T-01-05: Static data disclosure | accept | All restaurant data is public Google Maps info |
| T-01-06: LocalStorage full | accept | Catch block in useLocalStorage allows in-memory-only fallback |

## Deviations from Plan

None — plan executed exactly as written. All code matches the plan's code specifications.

The AppContext.tsx omits the unused `RESTAURANTS` import (the plan showed it in the import list but the component body never uses it — removed to prevent a TypeScript unused-import warning under strict mode).

## Known Stubs

- `src/App.tsx`: Still renders placeholder `<h1>` — intentional per plan spec. Full AppShell comes in Phase 4. The `AppContextProvider` wrapper is now in place for downstream phases.

## Threat Flags

None. No new network endpoints, auth paths, or file access patterns. LocalStorage access is entirely client-side with no data leaving the browser.

## Self-Check: PASSED
