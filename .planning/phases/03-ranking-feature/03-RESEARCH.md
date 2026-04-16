# Phase 3: Ranking Feature — Research

**Researched:** 2026-04-16
**Domain:** dnd-kit v6 cross-container drag-and-drop, React 18, LocalStorage persistence
**Confidence:** HIGH

---

## Summary

Phase 3 builds the tier-ranking board: a `DndContext` wrapping 7 `TierRow` components + an `UnrankedPool`, all backed by `AppStateContext` and persisted to LocalStorage. All required packages are already installed (`@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 8.0.0, `@dnd-kit/utilities` 3.2.2). The full type system (`UserRankings`, `Tier`, `AppState`), the `useRankings` hook, `useLocalStorage`, and `AppStateContext` are implemented and production-ready.

The implementation pattern for cross-container drag is: each container (tiers + pool) gets a `SortableContext`. The single `DndContext.onDragEnd` handler reads `active.data.current?.sortable.containerId` to identify the source container and `over.id` to identify the destination container or target card. `arrayMove` handles within-container reordering; a splice-based insert handles cross-container moves. The updated `UserRankings` object is immediately written to `AppStateContext` via `setRankings`, which triggers `useRankings`'s `setStored` to persist to LocalStorage atomically.

The critical non-obvious concern is the Tailwind purge trap: tier color classes must only be referenced through the pre-instantiated `TIER_STYLES` static object (all classes present as string literals in `src/constants/tierStyles.ts`), never constructed dynamically at render time. This is already reflected in `tailwind.config.ts` as an extended color palette, but the static object must still be the sole runtime reference. A UI-SPEC contract exists at `.planning/phases/03-ranking-feature/03-UI-SPEC.md` and defines all visual details — the planner must treat it as locked.

**Primary recommendation:** Follow the two-plan split exactly as outlined in the ROADMAP: 03-01 installs/wires infra (DndContext, sensors, static TIER_STYLES, TierRow, UnrankedPool skeletons with SortableContext); 03-02 adds cross-container logic, DragOverlay, LocalStorage writes, and Reset.

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| RANK-01 | Tier-Board with 7 rows: S, A, B, C, D, E, F | `TIERS` array in `data/restaurants.ts` enumerates all 7; `TierRow` renders one per tier |
| RANK-02 | Unranked pool with all unassigned restaurants | `UserRankings.unranked` array already modeled; `UnrankedPool` component wraps `SortableContext` with `id="pool"` |
| RANK-03 | Drag from pool into any tier row | Cross-container `onDragEnd` handler; `SortableContext` per container; `useSortable` on each card |
| RANK-04 | Drag between any two tier rows | Same cross-container handler; source = `active.data.current.sortable.containerId`; destination = `over.id` or its container |
| RANK-05 | Reorder within a single tier row | `arrayMove` in `onDragEnd` when source container === destination container |
| RANK-06 | DragOverlay ghost during drag | `<DragOverlay>` from `@dnd-kit/core`; renders copy of `RestaurantCard` at `opacity-95 scale-105 rotate-1 shadow-2xl` |
| RANK-07 | TouchSensor delay:250ms + PointerSensor distance:8; no scroll conflict | `useSensors(useSensor(PointerSensor, {activationConstraint:{distance:8}}), useSensor(TouchSensor, {activationConstraint:{delay:250,tolerance:5}}))` |
| RANK-08 | Rankings persisted to LocalStorage on every drop | `setRankings(newRankings)` in `onDragEnd` calls `useRankings`'s `setStored` → `localStorage.setItem` |
| RANK-09 | Reset button clears all tier assignments | `resetRankings()` from `AppStateContext`; wired to "Zurücksetzen" button |
| RANK-10 | Static `TIER_STYLES` lookup object (no Tailwind purge) | `src/constants/tierStyles.ts` with all 7 tier classes as string literals; imported by `TierRow` |
</phase_requirements>

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Drag-and-drop interaction | Browser/Client | — | All DnD events are pointer/touch events in the browser; no server involvement |
| Rankings state management | Frontend (React context) | — | `AppStateContext` via `useReducer` / `useRankings` owns the in-memory rankings |
| Persistence on drop | Browser/Client (LocalStorage) | — | `useRankings` writes to `window.localStorage` on every `setRankings` call |
| Tier color resolution | Static constants | Build (Tailwind) | `TIER_STYLES` resolves colors at compile time; Tailwind purge must see all class strings |
| Component rendering | Frontend (React) | — | `RankingView`, `TierRow`, `UnrankedPool`, `RestaurantCard`, `DragOverlay` are all pure React components |
| Reset action | Frontend (React context) | Browser/Client | `resetRankings()` in context clears in-memory state; `useRankings` clears LocalStorage |

---

## Standard Stack

### Core (already installed — verified)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@dnd-kit/core` | 6.3.1 | `DndContext`, `DragOverlay`, `PointerSensor`, `TouchSensor`, `useSensor`, `useSensors` | Locked decision in STATE.md; already in `node_modules` |
| `@dnd-kit/sortable` | 8.0.0 | `SortableContext`, `useSortable`, `arrayMove` | Locked decision; already in `node_modules` |
| `@dnd-kit/utilities` | 3.2.2 | `CSS.Transform.toString` for `useSortable` transform application | Companion utility package; already in `node_modules` |
| React | 18.3.1 | Component model, hooks, context | Project foundation |
| TypeScript | 5.9.3 | Type safety | Project foundation |

[VERIFIED: /Users/mstraeter/Documents/Repos/Stephen/package.json + node_modules version checks]

**No new package installation required for Phase 3.** All dnd-kit packages are already present.

### Supporting Files (already implemented — verified)

| File | Purpose | Status |
|------|---------|--------|
| `src/types/index.ts` | `UserRankings`, `Tier`, `AppState`, `AppAction` types | Complete |
| `src/context/AppContext.tsx` | `AppStateContext` with `rankings`, `setRankings`, `resetRankings` | Complete |
| `src/hooks/useRankings.ts` | LocalStorage persistence, schema versioning, reset | Complete |
| `src/hooks/useLocalStorage.ts` | Generic typed LocalStorage hook | Complete |
| `src/data/restaurants.ts` | 12 restaurants + `TIERS` array | Complete |
| `tailwind.config.ts` | Tier color tokens pre-configured | Complete |
| `src/styles/glass.css` | `.glass-card`, `.glass-nav` classes | Complete |

[VERIFIED: codebase file reads above]

### New Files Phase 3 Creates

| File | Purpose |
|------|---------|
| `src/constants/tierStyles.ts` | `TIER_STYLES` static object (RANK-10) |
| `src/components/ranking/RankingView.tsx` | Root component; owns `DndContext`, `DragOverlay` |
| `src/components/ranking/TierRow.tsx` | Single tier row with `SortableContext` + droppable area |
| `src/components/ranking/UnrankedPool.tsx` | Unranked pool with `SortableContext` |
| `src/components/ranking/RestaurantCard.tsx` | Draggable card using `useSortable` |

`src/components/ranking/` already has a `.gitkeep` placeholder — directory exists.

---

## Architecture Patterns

### System Architecture Diagram

```
User (pointer/touch)
        │
        ▼
┌─────────────────────────────────────────────────────┐
│  RankingView                                         │
│  ┌─────────────────────────────────────────────┐   │
│  │  DndContext (sensors: Pointer + Touch)       │   │
│  │   onDragStart → set activeId state           │   │
│  │   onDragEnd   → update rankings + persist    │   │
│  │   onDragCancel → clear activeId              │   │
│  │                                              │   │
│  │  ┌──────────────┐  ┌──────────────────────┐ │   │
│  │  │  TierRow [S] │  │  TierRow [A] … [F]   │ │   │
│  │  │  SortableCtx │  │  SortableContext each │ │   │
│  │  │  items=      │  │  items= rankings[T]   │ │   │
│  │  │  rankings.S  │  └──────────────────────┘ │   │
│  │  │  RestCard×N  │                            │   │
│  │  └──────────────┘                            │   │
│  │                                              │   │
│  │  ┌──────────────────────────────────────┐   │   │
│  │  │  UnrankedPool                         │   │   │
│  │  │  SortableContext items=rankings.unrank│   │   │
│  │  │  RestaurantCard × N                  │   │   │
│  │  └──────────────────────────────────────┘   │   │
│  │                                              │   │
│  │  DragOverlay → RestaurantCard (elevated)     │   │
│  └─────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
        │  onDragEnd fires
        ▼
AppStateContext.setRankings(newRankings)
        │
        ▼
useRankings → useLocalStorage → localStorage.setItem('rs1-taxiteller-rankings', …)
```

### Recommended Project Structure

```
src/
├── constants/
│   └── tierStyles.ts          # TIER_STYLES static lookup (RANK-10)
├── components/
│   └── ranking/
│       ├── RankingView.tsx    # DndContext root, DragOverlay, layout
│       ├── TierRow.tsx        # SortableContext per tier + drop area
│       ├── UnrankedPool.tsx   # SortableContext for unranked + header
│       └── RestaurantCard.tsx # useSortable draggable card
├── context/
│   └── AppContext.tsx         # [DONE] rankings state + setRankings + resetRankings
└── hooks/
    └── useRankings.ts         # [DONE] LocalStorage persistence
```

### Pattern 1: Cross-Container onDragEnd Handler

**What:** Moves a card between two `SortableContext` containers (tier→tier, pool→tier, tier→pool).
**When to use:** Whenever `active.data.current.sortable.containerId !== destinationContainer`.

```typescript
// Source: @dnd-kit/core v6 DndContext API [VERIFIED: node_modules exports]
import { DndContext, DragEndEvent, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove } from '@dnd-kit/sortable';

function RankingView() {
  const { rankings, setRankings } = useAppState();
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;
    const sourceContainer = active.data.current?.sortable.containerId as string;

    // Resolve destination container: 'S'|'A'|'B'|'C'|'D'|'E'|'F'|'unranked'
    const destContainer = resolveContainer(overId, rankings);

    if (sourceContainer === destContainer) {
      // Reorder within same container (RANK-05)
      const items = rankings[sourceContainer as keyof UserRankings];
      const oldIndex = items.indexOf(activeId);
      const newIndex = items.indexOf(overId);
      if (oldIndex !== newIndex) {
        setRankings({ ...rankings, [sourceContainer]: arrayMove(items, oldIndex, newIndex) });
      }
    } else {
      // Cross-container move (RANK-03, RANK-04)
      const sourceItems = rankings[sourceContainer as keyof UserRankings].filter(id => id !== activeId);
      const destItems = [...rankings[destContainer as keyof UserRankings]];
      const insertIndex = destItems.indexOf(overId);
      if (insertIndex === -1) {
        destItems.push(activeId);
      } else {
        destItems.splice(insertIndex, 0, activeId);
      }
      setRankings({
        ...rankings,
        [sourceContainer]: sourceItems,
        [destContainer]: destItems,
      });
    }
    setActiveId(null);
  }

  return (
    <DndContext sensors={sensors} onDragStart={e => setActiveId(e.active.id as string)} onDragEnd={handleDragEnd} onDragCancel={() => setActiveId(null)}>
      {/* TierRows + UnrankedPool */}
      <DragOverlay dropAnimation={null}>
        {activeId ? <RestaurantCard id={activeId} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
```

[VERIFIED: @dnd-kit/core v6.3.1 exports + sortable v8.0.0 exports confirmed in node_modules]

### Pattern 2: resolveContainer Helper

**What:** Given an `over.id` (which can be a card id or a container id), determine which container it belongs to.

```typescript
// Utility to resolve destination container from over.id
function resolveContainer(overId: string, rankings: UserRankings): string {
  // If overId is a container key directly (dropped onto empty tier row or pool header)
  const allContainerIds = ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'unranked'];
  if (allContainerIds.includes(overId)) return overId;

  // Otherwise, find which container holds the card we're hovering over
  for (const key of allContainerIds) {
    if ((rankings[key as keyof UserRankings] as string[]).includes(overId)) {
      return key;
    }
  }
  return 'unranked'; // fallback
}
```

[ASSUMED] — Pattern derived from dnd-kit community conventions; the exact logic is straightforward but the specific implementation above is not from official docs.

### Pattern 3: useSortable Card

**What:** Applies drag handles and transforms to a card.
**When to use:** Every `RestaurantCard` instance.

```typescript
// Source: @dnd-kit/sortable v8 useSortable [VERIFIED: node_modules exports]
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function RestaurantCard({ id, isOverlay = false }: { id: string; isOverlay?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={[
        'w-40 flex-none min-h-16 rounded-xl flex flex-col gap-1 p-3',
        'bg-white/15 backdrop-blur-md border border-white/20 shadow-md',
        'cursor-grab active:cursor-grabbing transition-all duration-150',
        isDragging && !isOverlay ? 'opacity-30' : 'opacity-100',
        isOverlay ? 'opacity-95 scale-105 rotate-1 shadow-2xl bg-white/25 border-white/30' : '',
      ].join(' ')}
    >
      {/* card content */}
    </div>
  );
}
```

[VERIFIED: @dnd-kit/sortable v8 exports `useSortable`; CSS utility from `@dnd-kit/utilities` v3.2.2]

### Pattern 4: SortableContext per Container

**What:** Each tier row and the pool wraps its cards in `SortableContext` with the container's item ids and a sorting strategy.

```typescript
// Source: @dnd-kit/sortable v8 SortableContext [VERIFIED: node_modules exports]
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';

// In TierRow:
<SortableContext items={rankings[tier]} strategy={rectSortingStrategy} id={tier}>
  {/* RestaurantCard × N */}
  {rankings[tier].length === 0 && <EmptyTierPlaceholder />}
</SortableContext>

// In UnrankedPool:
<SortableContext items={rankings.unranked} strategy={rectSortingStrategy} id="unranked">
  {/* RestaurantCard × N */}
</SortableContext>
```

**Why `rectSortingStrategy`:** Cards are displayed in a flex-wrap grid, not a single axis. `rectSortingStrategy` handles 2D placement. `horizontalListSortingStrategy` would only work for single-row lists.

[VERIFIED: @dnd-kit/sortable v8 exports `rectSortingStrategy`]

### Pattern 5: TIER_STYLES Static Object

**What:** All tier-specific Tailwind classes as pre-instantiated string literals.
**Why critical:** Tailwind's purge scanner only detects complete class names that appear as string literals in source. Dynamically constructed class names (e.g., `` `bg-tier-${tier}` ``) are purged in production.

```typescript
// src/constants/tierStyles.ts
// Source: REQUIREMENTS.md RANK-10, UI-SPEC.md [VERIFIED: both files read]
export const TIER_STYLES: Record<string, { bg: string; border: string; label: string }> = {
  S: { bg: 'bg-[#FF6B6B]',  border: 'border-[#FF6B6B]',  label: '#FF6B6B' },
  A: { bg: 'bg-[#FFA94D]',  border: 'border-[#FFA94D]',  label: '#FFA94D' },
  B: { bg: 'bg-[#FFE066]',  border: 'border-[#FFE066]',  label: '#FFE066' },
  C: { bg: 'bg-[#8CE99A]',  border: 'border-[#8CE99A]',  label: '#8CE99A' },
  D: { bg: 'bg-[#69DB7C]',  border: 'border-[#69DB7C]',  label: '#69DB7C' },
  E: { bg: 'bg-[#38D9A9]',  border: 'border-[#38D9A9]',  label: '#38D9A9' },
  F: { bg: 'bg-[#66D9E8]',  border: 'border-[#66D9E8]',  label: '#66D9E8' },
};
```

Note: `tailwind.config.ts` already defines `tier.S` through `tier.F` color tokens. However, those tokens generate classes like `bg-tier-S`, not `bg-[#FF6B6B]`. The UI-SPEC mandates the arbitrary value syntax `bg-[#hex]` for the static object. Both are safe from purge as long as they appear as complete string literals. Using arbitrary values as specified in the UI-SPEC is the correct approach — it avoids any ambiguity about token resolution.

[VERIFIED: tailwind.config.ts read; UI-SPEC.md color section read]

### Anti-Patterns to Avoid

- **Dynamic class construction:** Never write `` `bg-tier-${tier}` `` or `` `bg-[${TIER_STYLES[tier].label}]` `` — these are purged. Always reference `TIER_STYLES[tier].bg` where the value is a pre-built string literal.
- **Single DndContext per container:** Do NOT create a separate `DndContext` per tier row. One `DndContext` wraps the entire ranking board; cross-container dragging only works within a single `DndContext`.
- **Updating state in onDragOver instead of onDragEnd for persistence:** `onDragOver` fires continuously during drag and is appropriate for visual reordering previews. For LocalStorage writes, only call `setRankings` in `onDragEnd`. Calling it in `onDragOver` would write to LocalStorage on every mouse movement.
- **Not using the `id` prop on SortableContext:** Omitting the `id` prop on `SortableContext` makes it impossible to read `active.data.current.sortable.containerId` in `onDragEnd`. Always pass `id={tier}` and `id="unranked"`.
- **Using `dropAnimation` on DragOverlay:** The UI-SPEC mandates `dropAnimation={null}` for instant snap on mobile. Do not set a custom drop animation.
- **TouchSensor without tolerance:** `{ delay: 250 }` alone can misfire. Always pair with `{ delay: 250, tolerance: 5 }` to give 5px of wiggle room for trembling fingers.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Drag-and-drop pointer capture | Custom `mousedown`/`touchmove` handlers | `@dnd-kit/core` `DndContext` | Touch event handling, scroll prevention, pointer capture, DragOverlay positioning are all non-trivial; dnd-kit solves them correctly |
| Sortable reorder calculation | Manual splice/index math for within-list reorder | `arrayMove` from `@dnd-kit/sortable` | Off-by-one errors in drag index calculation are a common bug; `arrayMove` is a one-liner |
| Scroll conflict on touch | `touch-action: none` on individual elements | `TouchSensor` with `delay: 250, tolerance: 5` | dnd-kit's TouchSensor handles touch event ownership correctly after the delay fires; manual `touch-action: none` breaks native scrolling for non-draggable areas |
| Drag ghost/overlay | Cloning the dragged element and positioning it with CSS | `DragOverlay` component | Portal-based rendering, pointer-following transform, and z-index management are already solved |
| LocalStorage schema migration | Hand-rolled version check | `useRankings` + `StoredRankings.version` | Already implemented in Phase 1 — reuse `setRankings` and `resetRankings` from `AppStateContext` |

**Key insight:** All custom DnD implementations eventually rediscover the edge cases dnd-kit already handles: pointer capture loss, multi-touch disambiguation, focus management, and iOS scroll prevention.

---

## Common Pitfalls

### Pitfall 1: Tailwind Purge of Dynamic Class Names
**What goes wrong:** Tier colors show correctly in development but are transparent/missing in `vite build` production output.
**Why it happens:** Tailwind's content scanner runs a regex over source files looking for complete class name strings. `` `bg-tier-${tier}` `` produces no match; only the template literal string itself would be scanned.
**How to avoid:** The `TIER_STYLES` static object in `src/constants/tierStyles.ts` must contain all 7 tier's classes as complete string literals. Never construct tier class names at runtime.
**Warning signs:** Colors visible in `vite dev` but absent in `vite preview`.

### Pitfall 2: Missing `id` Prop on SortableContext
**What goes wrong:** `active.data.current?.sortable.containerId` is `undefined` in `onDragEnd`, making it impossible to identify which container the drag started from.
**Why it happens:** The `id` prop on `SortableContext` is how dnd-kit populates `containerId` in sortable data. It is optional in the type signature but functionally required for cross-container logic.
**How to avoid:** Always pass `id={tier}` to each TierRow's `SortableContext` and `id="unranked"` to UnrankedPool's `SortableContext`.
**Warning signs:** `active.data.current?.sortable.containerId` is `undefined`; cross-container moves silently fail.

### Pitfall 3: TouchSensor Scroll Conflict
**What goes wrong:** On mobile, dragging a card also scrolls the page, or vice versa — the page scrolls when the user intends to drag.
**Why it happens:** Without the 250ms delay, dnd-kit competes with the browser's native scroll gesture from the first touch event.
**How to avoid:** `useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })`. The delay gives the browser 250ms to decide scroll intent; after that, dnd-kit captures the touch.
**Warning signs:** Accidental scrolling on mobile when starting a drag; or cards fail to lift on the first touch attempt.

### Pitfall 4: onDragOver-based State Updates Cause Write Storms
**What goes wrong:** LocalStorage is written dozens of times per second during a drag, causing visible jank and potential storage quota errors.
**Why it happens:** `onDragOver` fires on every pointer move event. If `setRankings` (which calls `localStorage.setItem`) is called there, every millimeter of pointer movement triggers a write.
**How to avoid:** Only call `setRankings` in `onDragEnd`. For visual drag-over feedback (highlighting the target container), use local component state (`isOver`) separate from the rankings state.
**Warning signs:** Sluggish drag performance, high CPU usage during drag, localStorage quota warnings.

### Pitfall 5: DragOverlay Ghost Misses activeId
**What goes wrong:** The `DragOverlay` renders nothing or renders the wrong card during drag.
**Why it happens:** `activeId` state is not set in `onDragStart`, or the restaurant data lookup fails because the id does not match `RESTAURANTS`.
**How to avoid:** Set `activeId` from `event.active.id` in `onDragStart`. Clear it in both `onDragEnd` and `onDragCancel`. The `RestaurantCard` rendered inside `DragOverlay` should accept `id` as a prop and look up data from the static `RESTAURANTS` array.
**Warning signs:** Empty `DragOverlay` during drag; overlay appears briefly then disappears.

### Pitfall 6: rectSortingStrategy vs horizontalListSortingStrategy
**What goes wrong:** Cards in a `flex-wrap` row are reordered incorrectly (e.g., only within a single row of the wrap) or the sort target is calculated wrong.
**Why it happens:** `horizontalListSortingStrategy` assumes all items are in a single horizontal line. `flex-wrap` layouts create implicit rows; `rectSortingStrategy` handles the 2D geometry.
**How to avoid:** Use `rectSortingStrategy` as the `strategy` prop on all `SortableContext` instances.
**Warning signs:** Dragging a card in a wrapped row only swaps with cards on the same visual row; moving to a different visual row doesn't register.

### Pitfall 7: App.tsx Integration — RankingView Replaces Entire Layout
**What goes wrong:** Trying to render `RankingView` next to the existing `MapView` in Phase 3 causes layout conflicts and premature Phase 4 complexity.
**Why it happens:** Tab navigation (`UX-01`) is Phase 4's responsibility. Phase 3 should test `RankingView` in isolation.
**How to avoid:** During Phase 3 development, temporarily render `<RankingView />` as the sole child of `AppContextProvider` in `App.tsx`. Phase 4 will add the tab shell. The UI-SPEC explicitly states this.
**Warning signs:** Attempting to build tab navigation in Phase 3; `RankingView` and `MapView` rendering simultaneously.

---

## Code Examples

Verified patterns from installed packages:

### Sensor Configuration (RANK-07)
```typescript
// Source: @dnd-kit/core v6.3.1 — useSensor, useSensors confirmed in node_modules exports
import { useSensor, useSensors, PointerSensor, TouchSensor } from '@dnd-kit/core';

const sensors = useSensors(
  useSensor(PointerSensor, {
    activationConstraint: { distance: 8 },
  }),
  useSensor(TouchSensor, {
    activationConstraint: { delay: 250, tolerance: 5 },
  })
);
```

### DragOverlay (RANK-06)
```typescript
// Source: @dnd-kit/core v6.3.1 — DragOverlay confirmed in node_modules exports
import { DragOverlay } from '@dnd-kit/core';

// Inside DndContext:
<DragOverlay dropAnimation={null}>
  {activeId
    ? <RestaurantCard id={activeId} isOverlay />
    : null}
</DragOverlay>
```

### arrayMove for Within-Container Reorder (RANK-05)
```typescript
// Source: @dnd-kit/sortable v8.0.0 — arrayMove confirmed in node_modules exports
import { arrayMove } from '@dnd-kit/sortable';

const oldIndex = rankings[container].indexOf(activeId);
const newIndex = rankings[container].indexOf(overId);
setRankings({
  ...rankings,
  [container]: arrayMove(rankings[container], oldIndex, newIndex),
});
```

### Reset (RANK-09)
```typescript
// Source: src/context/AppContext.tsx + src/hooks/useRankings.ts [VERIFIED: file reads]
const { resetRankings } = useAppState();

<button
  type="button"
  aria-label="Alle Restaurants zurücksetzen"
  onClick={resetRankings}
  className="px-3 py-1.5 rounded-lg text-sm font-normal bg-[#FF6B6B]/20 text-[#FF6B6B] border border-[#FF6B6B]/40 hover:bg-[#FF6B6B]/30 transition-colors duration-150"
>
  Zurücksetzen
</button>
```

---

## Runtime State Inventory

> Step 2.5 evaluation: Phase 3 is not a rename/refactor/migration phase. No runtime state inventory required.

None — greenfield component implementation, no existing named strings being renamed.

---

## Environment Availability

> Phase 3 has no new external dependencies. All required packages are already installed.

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| `@dnd-kit/core` | RANK-03 through RANK-07 | ✓ | 6.3.1 | — |
| `@dnd-kit/sortable` | RANK-03, RANK-04, RANK-05 | ✓ | 8.0.0 | — |
| `@dnd-kit/utilities` | `CSS.Transform.toString` in RestaurantCard | ✓ | 3.2.2 | — |
| Node / npm | Build tooling | ✓ | Project already running | — |

**Missing dependencies with no fallback:** None.

**No `npm install` step required in Phase 3.**

[VERIFIED: /Users/mstraeter/Documents/Repos/Stephen/package.json + node_modules directory]

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `react-beautiful-dnd` | `@dnd-kit` | ~2021 | RBD is unmaintained (archived Jan 2023); dnd-kit is the current standard for React DnD |
| `react-dnd` | `@dnd-kit` | ~2022 (in this ecosystem) | react-dnd requires backend providers; dnd-kit is simpler and touch-native |
| `DragDropProvider` (dnd-kit v0.x/react) | `DndContext` (dnd-kit core v6) | The v0.x `@dnd-kit/react` package is a different experimental package | **Critical:** The installed package is `@dnd-kit/core` v6, which uses `DndContext` — NOT `DragDropProvider`. Context7 docs show both APIs; only the `DndContext` API applies here. |

**Deprecated/outdated:**
- `react-beautiful-dnd`: Archived, no longer maintained. Do not use.
- `@dnd-kit/react` `DragDropProvider`: This is a separate experimental v0.x package. The project uses `@dnd-kit/core` v6 which exports `DndContext`. These are different APIs.

[VERIFIED: node_modules/@dnd-kit/core/dist/core.esm.js exports confirmed `DndContext`, not `DragDropProvider`]

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `resolveContainer` helper pattern for finding destination container from `over.id` | Architecture Patterns, Pattern 2 | If wrong: cross-container moves misfire. Mitigation: straightforward logic, easy to test manually |
| A2 | `rectSortingStrategy` is the correct strategy for `flex-wrap` card grids | Architecture Patterns, Pattern 4 | If wrong: drag-sort order is calculated incorrectly. Mitigation: try `horizontalListSortingStrategy` as fallback if wrap reorder feels wrong |

---

## Open Questions

1. **App.tsx integration during Phase 3 development**
   - What we know: The UI-SPEC says RankingView renders as the sole content in development; tab navigation is Phase 4.
   - What's unclear: Whether Phase 3 should temporarily replace App.tsx content or add a conditional flag.
   - Recommendation: Simplest approach is to temporarily replace the App.tsx child of `AppContextProvider` with `<RankingView />` for Phase 3 development. The planner should make this an explicit task step so it's not forgotten before Phase 4.

2. **onDragOver live preview vs onDragEnd commit**
   - What we know: The ROADMAP only mentions `onDragEnd` for the cross-container logic.
   - What's unclear: Whether a live drag-over preview (showing the card in its prospective position as the user hovers) is in scope.
   - Recommendation: The ROADMAP and requirements do not mention live preview. Implement preview only in `onDragEnd` to keep complexity minimal. The 5% visual difference is not worth the complexity of maintaining dual state.

---

## Sources

### Primary (HIGH confidence)
- `/Users/mstraeter/Documents/Repos/Stephen/node_modules/@dnd-kit/core/dist/core.esm.js` — verified exports: `DndContext`, `DragOverlay`, `PointerSensor`, `TouchSensor`, `useSensor`, `useSensors`
- `/Users/mstraeter/Documents/Repos/Stephen/node_modules/@dnd-kit/sortable/dist/sortable.esm.js` — verified exports: `SortableContext`, `useSortable`, `arrayMove`, `rectSortingStrategy`
- `/Users/mstraeter/Documents/Repos/Stephen/src/types/index.ts` — `UserRankings`, `Tier`, `AppState` types confirmed
- `/Users/mstraeter/Documents/Repos/Stephen/src/context/AppContext.tsx` — `setRankings`, `resetRankings` API confirmed
- `/Users/mstraeter/Documents/Repos/Stephen/src/hooks/useRankings.ts` — LocalStorage key `rs1-taxiteller-rankings`, schema version `v1` confirmed
- `/Users/mstraeter/Documents/Repos/Stephen/.planning/phases/03-ranking-feature/03-UI-SPEC.md` — visual contract, component specs, interaction contract, TIER_STYLES shape
- `/Users/mstraeter/Documents/Repos/Stephen/tailwind.config.ts` — tier color tokens confirmed
- `/Users/mstraeter/Documents/Repos/Stephen/src/styles/glass.css` — `.glass-card`, `.glass-nav` classes confirmed

### Secondary (MEDIUM confidence)
- Context7 `/clauderic/dnd-kit` and `/websites/dndkit` — dnd-kit API patterns (note: some docs show the newer `@dnd-kit/react` v0.x API; `DndContext` pattern applies to the v6 package installed here)

### Tertiary (LOW confidence)
- None

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages verified in node_modules with exact versions
- Architecture: HIGH — type system and context hooks verified by reading source; cross-container pattern is straightforward dnd-kit usage
- Pitfalls: HIGH — Tailwind purge pitfall verified against tailwind.config.ts; sensor config verified against REQUIREMENTS.md; all others standard dnd-kit gotchas

**Research date:** 2026-04-16
**Valid until:** 2026-07-16 (stable libraries; dnd-kit v6 is mature)
