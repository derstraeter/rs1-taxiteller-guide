---
phase: 03-ranking-feature
plan: "01"
subsystem: ranking
tags: [dnd-kit, drag-and-drop, tier-ranking, glassmorphism, components]
dependency_graph:
  requires:
    - src/context/AppContext.tsx (useAppState hook)
    - src/data/restaurants.ts (RESTAURANTS, TIERS)
    - src/types/index.ts (Tier, UserRankings)
    - src/styles/glass.css (glass-card class)
  provides:
    - src/constants/tierStyles.ts (TIER_STYLES lookup)
    - src/components/ranking/RestaurantCard.tsx (draggable card)
    - src/components/ranking/TierRow.tsx (tier container)
    - src/components/ranking/UnrankedPool.tsx (pool container)
    - src/components/ranking/RankingView.tsx (root ranking component)
  affects:
    - Phase 03 Plan 02 (cross-container drag logic builds on these containers)
tech_stack:
  added:
    - "@dnd-kit/core ^6.3.1 (DndContext, DragOverlay, PointerSensor, TouchSensor)"
    - "@dnd-kit/sortable ^8.0.0 (useSortable, SortableContext, rectSortingStrategy)"
    - "@dnd-kit/utilities ^3.2.2 (CSS.Transform.toString)"
  patterns:
    - "Array-join conditional class composition (no clsx/cn)"
    - "TIER_STYLES static object — all 7 tiers as complete string literals (RANK-10)"
    - "SortableContext per container with required id prop for containerId resolution"
    - "useSortable hook with isDragging + isOverlay visual states"
key_files:
  created:
    - src/constants/tierStyles.ts
    - src/components/ranking/RestaurantCard.tsx
    - src/components/ranking/TierRow.tsx
    - src/components/ranking/UnrankedPool.tsx
    - src/components/ranking/RankingView.tsx
  modified: []
decisions:
  - "handleDragEnd in RankingView is a placeholder (sets activeId only) — full cross-container logic deferred to Plan 02 per plan spec"
  - "DragOverlay uses dropAnimation={null} for instant snap on mobile"
  - "TIER_STYLES uses complete string literal Tailwind classes to prevent purge"
metrics:
  duration: "~20 minutes"
  completed_date: "2026-04-16"
  tasks_completed: 2
  tasks_total: 2
  files_created: 5
  files_modified: 0
---

# Phase 03 Plan 01: Ranking Board Infrastructure Summary

Ranking board scaffold complete — TIER_STYLES static object plus all four React components (RestaurantCard, TierRow, UnrankedPool, RankingView) with dnd-kit wiring and SortableContext per container.

## What Was Built

Five new files establish the visual ranking board:

- **`src/constants/tierStyles.ts`** — Static TIER_STYLES lookup with `bg`, `border`, `label` string literals for all 7 tiers (S–F). Complete string literals prevent Tailwind purge. Required before first production build (RANK-10).

- **`src/components/ranking/RestaurantCard.tsx`** — Draggable card using `useSortable({ id })`. Props: `{ id, isOverlay? }`. Visual states: default (`bg-white/15`), dragging-source (`opacity-30`), overlay (`scale-105 rotate-1 shadow-2xl`). Renders restaurant name, rating star in `#FFA94D`, and optional Taxiteller badge.

- **`src/components/ranking/TierRow.tsx`** — Horizontal tier strip with 56px color band (`TIER_STYLES[tier].bg`) and `SortableContext id={tier}` card drop area. Empty state: dashed border placeholder. Role/aria-label for accessibility.

- **`src/components/ranking/UnrankedPool.tsx`** — Pool container with `SortableContext id="unranked"`. Header row shows "Unbewertet" + reactive count badge. Empty state: italic message when all restaurants are ranked.

- **`src/components/ranking/RankingView.tsx`** — Root component owning `DndContext` with `PointerSensor` (distance:8) + `TouchSensor` (delay:250, tolerance:5). Renders 7 `TierRow` components via TIERS array, `UnrankedPool`, `DragOverlay` (dropAnimation=null), and Reset button wired to `resetRankings`.

## Commits

| Task | Description | Hash |
|------|-------------|------|
| Task 1 | TIER_STYLES + RestaurantCard | 367e99c |
| Task 2 | TierRow + UnrankedPool + RankingView | 1ba0b91 |

## Verification

- TypeScript: `npx tsc --noEmit` — PASS (zero errors)
- All 5 files exist at correct paths
- TIER_STYLES: 7 tier entries, all complete string literals
- Every SortableContext has `id` prop (tier letter or "unranked")
- DndContext: PointerSensor distance:8, TouchSensor delay:250 tolerance:5
- DragOverlay: `dropAnimation={null}`, renders `RestaurantCard isOverlay`
- Reset button: `type="button"`, aria-label, wired to `resetRankings`

## Deviations from Plan

None — plan executed exactly as written. `handleDragEnd` is intentionally a placeholder per plan spec; full cross-container logic is Plan 02's responsibility.

## Known Stubs

`handleDragEnd` in `RankingView.tsx` only clears `activeId` — cross-container drag logic is intentionally deferred to Plan 02 (03-02). This is documented in the code comment and plan spec, not an oversight.

## Threat Surface Scan

No new network endpoints, auth paths, file access patterns, or schema changes introduced. All new files are pure client-side React components reading from AppContext (already established trust boundary). No new threat flags.

## Self-Check: PASSED

Files verified:
- src/constants/tierStyles.ts — FOUND
- src/components/ranking/RestaurantCard.tsx — FOUND
- src/components/ranking/TierRow.tsx — FOUND
- src/components/ranking/UnrankedPool.tsx — FOUND
- src/components/ranking/RankingView.tsx — FOUND

Commits verified:
- 367e99c — FOUND
- 1ba0b91 — FOUND
