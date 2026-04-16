---
phase: 03-ranking-feature
reviewed: 2026-04-16T00:00:00Z
depth: standard
files_reviewed: 6
files_reviewed_list:
  - src/App.tsx
  - src/components/ranking/RankingView.tsx
  - src/components/ranking/RestaurantCard.tsx
  - src/components/ranking/TierRow.tsx
  - src/components/ranking/UnrankedPool.tsx
  - src/constants/tierStyles.ts
findings:
  critical: 0
  warning: 3
  info: 3
  total: 6
status: issues_found
---

# Phase 03: Code Review Report

**Reviewed:** 2026-04-16T00:00:00Z
**Depth:** standard
**Files Reviewed:** 6
**Status:** issues_found

## Summary

The ranking feature is well-structured overall. The dnd-kit integration follows established patterns correctly, state management is clean, and the type contracts between modules are consistent. No security vulnerabilities or critical bugs were found.

Three warnings were identified:

1. `sourceContainer` in `handleDragEnd` is read from `active.data.current?.sortable.containerId` without a null-guard — if `data.current` is absent (e.g., the dragged item was not registered via `useSortable`), this produces `undefined`, which silently corrupts rankings state.
2. `resolveContainer` has a hardcoded container ID list that diverges from the single source of truth (`TIERS` in `restaurants.ts`). Adding or removing a tier requires updating two locations.
3. `RestaurantCard` calls `useSortable` unconditionally before the early-return guard for a missing restaurant, which means dnd-kit registers a sortable node for an unknown ID whenever the component renders with a bad `id` prop.

Three informational items are also noted below.

## Warnings

### WR-01: Unguarded `sortable.containerId` access can silently corrupt state

**File:** `src/components/ranking/RankingView.tsx:46`

**Issue:** `active.data.current?.sortable.containerId` uses optional chaining on `data.current` but then chains `.sortable.containerId` without a further guard. If `data.current` is `undefined` (the optional chain short-circuits), the entire expression evaluates to `undefined`. This value is then passed as `sourceContainer` into `resolveContainer` and used as a key into `rankings`. A cross-container drag from an unregistered draggable would silently spread `undefined`-keyed entries into state.

In practice, dnd-kit always populates `data.current.sortable` for items registered via `useSortable`, but the fallback path to `undefined` is still reachable (e.g., if a DragStart fires for a non-sortable draggable in a future refactor, or during testing).

**Fix:**
```tsx
const sourceContainer = (active.data.current?.sortable?.containerId ?? null) as string | null;

if (!sourceContainer) {
  setActiveId(null);
  return;
}
```

---

### WR-02: Hardcoded container ID list in `resolveContainer` diverges from `TIERS`

**File:** `src/components/ranking/RankingView.tsx:14`

**Issue:** `resolveContainer` maintains its own array `['S', 'A', 'B', 'C', 'D', 'E', 'F', 'unranked']`. This list must be kept in sync with `TIERS` from `src/data/restaurants.ts` and with `UserRankings` in `src/types/index.ts`. Adding a tier (e.g., `'G'`) requires updating three separate locations, and the compiler will not catch a missed update in `resolveContainer`.

**Fix:** Derive the list from the canonical sources:
```tsx
import { TIERS } from '@/data/restaurants';

function resolveContainer(overId: string, rankings: UserRankings): string {
  const allContainerIds = [...TIERS, 'unranked'] as string[];
  if (allContainerIds.includes(overId)) return overId;
  for (const key of allContainerIds) {
    if ((rankings[key as keyof UserRankings] as string[]).includes(overId)) {
      return key;
    }
  }
  return 'unranked';
}
```

---

### WR-03: `useSortable` called before early-return guard in `RestaurantCard`

**File:** `src/components/ranking/RestaurantCard.tsx:14-21`

**Issue:** `useSortable({ id })` is invoked on line 14, and the `if (!restaurant) return null` guard is on line 21. React's rules of hooks require hooks to be called unconditionally, so the order here is technically correct — but the result is that dnd-kit registers a sortable node for every `id` passed in, even an unknown one, before the component bails out. The node is registered but the DOM ref is never attached (because `return null` skips the JSX), leaving a dangling registration in the dnd-kit internal registry until the component unmounts.

This does not crash at runtime, but it can cause subtle drag-target misresolution if `RESTAURANTS` and the stored `rankings` IDs ever diverge (e.g., after a data migration removes a restaurant entry without clearing localStorage).

**Fix:** Either validate the ID before rendering `RestaurantCard` (preferred — filter at the call sites in `TierRow` and `UnrankedPool`), or convert the early return into a conditional render so the hook always runs and the ref is always attached:

```tsx
// Preferred: guard at call site in TierRow / UnrankedPool
{items
  .filter(id => RESTAURANTS.some(r => r.id === id))
  .map(id => <RestaurantCard key={id} id={id} />)
}
```

---

## Info

### IN-01: `tabIndex={0}` duplicates dnd-kit's own keyboard accessibility attributes

**File:** `src/components/ranking/RestaurantCard.tsx:29`

**Issue:** `tabIndex={0}` is set explicitly on the card element. The `{...attributes}` spread from `useSortable` already includes a `tabIndex` (set to `0` by dnd-kit to enable keyboard-driven DnD). The explicit prop overwrites the spread value and could conflict if dnd-kit changes its default in a future version.

**Fix:** Remove the explicit `tabIndex={0}` and rely on `{...attributes}`:
```tsx
<div
  ref={setNodeRef}
  style={style}
  {...attributes}
  {...listeners}
  className={...}
>
```

---

### IN-02: `TIER_STYLES` lookup in `TierRow` is unguarded

**File:** `src/components/ranking/TierRow.tsx:20`

**Issue:** `TIER_STYLES[tier]` is accessed without a fallback. The `TIER_STYLES` record is typed as `Record<string, ...>` so TypeScript does not flag missing keys, but a `tier` value not present in the record (e.g., after a future tier addition before `tierStyles.ts` is updated) will produce `undefined` and throw at `.bg` access.

**Fix:** Add a defensive fallback or narrow `TIER_STYLES` to `Record<Tier, ...>` so TypeScript catches missing entries at compile time:
```ts
// src/constants/tierStyles.ts
import type { Tier } from '@/types';
export const TIER_STYLES: Record<Tier, { bg: string; border: string; label: string }> = { ... };
```

This ensures TypeScript errors at any call site using an unrecognised tier string.

---

### IN-03: `AppAction` type defines `SET_RANKINGS` and `RESET_RANKINGS` actions that are unused

**File:** `src/types/index.ts:48-50`

**Issue:** The `AppAction` discriminated union includes `SET_RANKINGS` and `RESET_RANKINGS` action types, but `appReducer` in `AppContext.tsx` only handles `SELECT`. The ranking state is managed entirely outside the reducer (via `useRankings`). The unused action types are dead type-level code that could mislead future contributors into thinking the reducer handles ranking mutations.

**Fix:** Either remove the unused action variants from `AppAction`, or add a comment clarifying the intended architecture:
```ts
/** Actions for the useReducer in AppContext. Rankings are managed separately by useRankings. */
export type AppAction =
  | { type: 'SELECT'; id: string | null };
```

---

_Reviewed: 2026-04-16T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
