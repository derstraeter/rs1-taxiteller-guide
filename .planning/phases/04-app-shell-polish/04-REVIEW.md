---
phase: 04-app-shell-polish
reviewed: 2026-04-17T00:00:00Z
depth: standard
files_reviewed: 10
files_reviewed_list:
  - netlify.toml
  - src/App.tsx
  - src/components/map/MapController.tsx
  - src/components/map/MapView.tsx
  - src/components/ranking/RankingView.tsx
  - src/components/ranking/TierRow.tsx
  - src/components/ranking/UnrankedPool.tsx
  - src/components/shell/AppShell.tsx
  - src/components/shell/TabNav.tsx
  - vercel.json
findings:
  critical: 0
  warning: 5
  info: 4
  total: 9
status: issues_found
---

# Phase 04: Code Review Report

**Reviewed:** 2026-04-17
**Depth:** standard
**Files Reviewed:** 10
**Status:** issues_found

## Summary

Ten files covering the app shell, tab navigation, map components, ranking board, and deployment configuration were reviewed. The architecture is clean: lazy-loading of `MapView`, the `MapController` invalidate-size / rAF-cancel fix, and `DndContext` drag-and-drop handling are all correctly structured. No security vulnerabilities or data-loss bugs were found.

Five warnings cover: an unsafe cast of drag-source container ID that silently becomes `undefined`, an incomplete ARIA tab pattern (missing `aria-controls` / `aria-labelledby` wiring), a double-scroll nesting risk between `AppShell` and `RankingView`, a `setNodeRef` placed only on the empty-state element in `UnrankedPool` meaning the drop zone disappears when items are present, and missing `tabIndex` management on tab buttons. Four informational items cover code quality: a duplicate `Tab` type, an uncancelled `requestAnimationFrame` in the prior review that was subsequently fixed (confirmed in current code), an undocumented magic zoom constant, and a `createMarkerIcon` allocation on every render.

---

## Warnings

### WR-01: Unsafe cast of `active.data.current?.sortable.containerId` — silent `undefined` on non-sortable drag source

**File:** `src/components/ranking/RankingView.tsx:46`

**Issue:** `active.data.current?.sortable.containerId` uses optional chaining on `data.current` but then accesses `.sortable.containerId` without guarding that `sortable` itself exists. If `data.current` is non-null but lacks the `sortable` key (e.g., a future draggable that is not inside a `SortableContext`), the expression throws `TypeError: Cannot read properties of undefined (reading 'containerId')`. The TypeScript cast to `string` hides this at compile time.

**Fix:** Add optional chaining on `.sortable` and provide a safe fallback:

```tsx
const sourceContainer =
  (active.data.current?.sortable?.containerId as string | undefined) ?? 'unranked';
if (!sourceContainer) return; // belt-and-suspenders: bail if still missing
```

Moving `setActiveId(null)` before the guard also ensures the overlay is always cleared:

```tsx
function handleDragEnd(event: DragEndEvent) {
  const { active, over } = event;
  setActiveId(null);
  if (!over) return;

  const draggedId = active.id as string;
  const overId = over.id as string;
  const sourceContainer = active.data.current?.sortable?.containerId as string | undefined;
  if (!sourceContainer) return;

  const destContainer = resolveContainer(overId, rankings);
  // ... rest unchanged
}
```

---

### WR-02: `setNodeRef` in `UnrankedPool` is bound only to the empty-state element — drop target disappears when items are present

**File:** `src/components/ranking/UnrankedPool.tsx:23-26`

**Issue:** `setNodeRef` from `useDroppable` is applied to the `<p>` element rendered when the pool is empty, and to the `<div>` wrapper when items exist. However the wrapping `<SortableContext>` container itself (the outer `<div>` with `glass-card`) does not receive `setNodeRef`. This means dnd-kit's drop detection uses whichever inner element has the ref. When the pool is non-empty, the ref is correctly on the item container. But when the pool is empty, the ref is on the `<p>` element — which has no defined height in the current styles beyond `py-4`. If that `<p>` collapses or is replaced by a different element in a future edit, the drop zone becomes inactive.

More critically: the conditional splits `setNodeRef` between two separate branches. Only one branch is in the DOM at a time. dnd-kit deregisters and re-registers the droppable on every empty/non-empty transition, which can miss a drop event fired exactly at the moment of transition.

**Fix:** Attach `setNodeRef` to the stable outer wrapper div instead:

```tsx
export function UnrankedPool() {
  const { rankings } = useAppState();
  const { setNodeRef } = useDroppable({ id: 'unranked' });

  return (
    <div
      ref={setNodeRef}                          // stable ref on outer container
      className="glass-card p-4 flex flex-col gap-3"
      role="region"
      aria-label="Unbewertete Restaurants"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-normal text-white/70">Unbewertet</span>
        <span className="text-xs text-white/50">{rankings.unranked.length} Restaurants</span>
      </div>
      <SortableContext items={rankings.unranked} strategy={rectSortingStrategy} id="unranked">
        {rankings.unranked.length === 0
          ? <p className="text-sm text-white/50 italic py-4 text-center">Alle Restaurants wurden bewertet.</p>
          : <div className="flex flex-row flex-wrap gap-2">
              {rankings.unranked.map(id => <RestaurantCard key={id} id={id} />)}
            </div>
        }
      </SortableContext>
    </div>
  );
}
```

---

### WR-03: ARIA tab pattern is incomplete — missing `aria-controls` and `aria-labelledby`

**File:** `src/components/shell/TabNav.tsx:18-32` and `src/components/shell/AppShell.tsx:19-39`

**Issue:** The `role="tab"` buttons have `aria-selected` but no `aria-controls` linking them to their panels. The `role="tabpanel"` divs carry no `id` and no `aria-labelledby` pointing back to their controlling tab. Screen readers cannot programmatically associate a tab with its panel, making assistive-technology navigation non-functional despite the correct roles being present.

**Fix:**

```tsx
// TabNav.tsx — add id and aria-controls to each button
<button
  key={tab}
  id={`tab-${tab}`}
  role="tab"
  aria-selected={activeTab === tab}
  aria-controls={`panel-${tab}`}
  ...
>

// AppShell.tsx — add id and aria-labelledby to each panel div
<div
  id="panel-karte"
  role="tabpanel"
  aria-labelledby="tab-karte"
  aria-hidden={activeTab !== 'karte'}
  ...
>
<div
  id="panel-ranking"
  role="tabpanel"
  aria-labelledby="tab-ranking"
  aria-hidden={activeTab !== 'ranking'}
  ...
>
```

---

### WR-04: Double-scroll nesting risk between `AppShell` ranking panel and `RankingView`

**File:** `src/components/shell/AppShell.tsx:36` and `src/components/ranking/RankingView.tsx:86`

**Issue:** `AppShell` sets `overflow-y-auto h-full` on the ranking tab panel div (line 36). `RankingView`'s root div (line 86) also sets `overflow-y-auto` but has no explicit height, so its height is determined by its content. The result is that `RankingView` grows to fit its children and its own scroll region is never activated — scrolling happens on the outer `AppShell` panel. This works coincidentally today but breaks if `RankingView` ever gets a height constraint: both scroll bars would appear simultaneously, creating a nested-scroll UX problem.

**Fix:** Assign explicit ownership of scrolling to a single element. The cleanest approach is to let `RankingView` own the scroll and remove it from `AppShell`:

```tsx
// AppShell.tsx — ranking panel: remove overflow-y-auto, keep h-full
<div
  role="tabpanel"
  aria-hidden={activeTab !== 'ranking'}
  className={activeTab === 'ranking' ? 'block h-full' : 'hidden'}
>

// RankingView.tsx — root div: add h-full so the scroll container has a fixed height
<div className="h-full overflow-y-auto">
```

---

### WR-05: Tab buttons missing `tabIndex` management — violates WAI-ARIA Tabs keyboard pattern

**File:** `src/components/shell/TabNav.tsx:17-32`

**Issue:** The WAI-ARIA Tabs pattern requires only the selected tab to be reachable via `Tab` key (`tabIndex={0}`), with inactive tabs set to `tabIndex={-1}` and arrow keys used to move focus between them. Currently all buttons are in the natural tab order simultaneously. Users navigating by keyboard will tab through both buttons before reaching page content instead of entering the panel directly.

**Fix:** Add `tabIndex` to each button:

```tsx
tabIndex={activeTab === tab ? 0 : -1}
```

For full compliance, add arrow-key `onKeyDown` handling on the `role="tablist"` div to move focus between tabs.

---

## Info

### IN-01: Duplicate `Tab` type declaration in `AppShell.tsx` and `TabNav.tsx`

**File:** `src/components/shell/AppShell.tsx:10` and `src/components/shell/TabNav.tsx:2`

**Issue:** `type Tab = 'karte' | 'ranking'` is declared independently in both files. Adding a third tab requires updating both declarations; a mismatch would produce a subtle type error only at the call site.

**Fix:** Extract the type to a shared location (e.g., `src/types/index.ts` or `src/components/shell/types.ts`) and import it in both files.

---

### IN-02: Magic number `14` for fly-to zoom level in `MapController`

**File:** `src/components/map/MapController.tsx:25`

**Issue:** `map.flyTo([...], 14)` uses a hardcoded zoom level with no label. The module-level `MAP_ZOOM = 10` in `MapView.tsx` establishes the convention of named constants for zoom values, but this zoom level is not named.

**Fix:**

```tsx
const FLY_TO_ZOOM = 14; // street-level zoom for selected restaurant focus
map.flyTo([restaurant.coordinates.lat, restaurant.coordinates.lon], FLY_TO_ZOOM);
```

---

### IN-03: `createMarkerIcon` allocates a new `L.DivIcon` on every render of `MapView`

**File:** `src/components/map/MapView.tsx:23-31`

**Issue:** `createMarkerIcon` is called inside the `RESTAURANTS.map(...)` render body, creating a new Leaflet `DivIcon` object per restaurant per render. Leaflet markers do not visually flicker because icon changes are applied via `setIcon`, but unnecessary allocations accumulate across re-renders triggered by any rankings state change.

**Fix:** Memoize at the module level by keying on the 7 tiers plus `null`:

```tsx
const TIER_ICON_CACHE = new Map<string, L.DivIcon>();

function getMarkerIcon(tier: Tier | null): L.DivIcon {
  const key = tier ?? 'unranked';
  if (!TIER_ICON_CACHE.has(key)) {
    TIER_ICON_CACHE.set(key, createMarkerIcon(tier));
  }
  return TIER_ICON_CACHE.get(key)!;
}
```

---

### IN-04: `getTierForRestaurant` iterates all tier arrays linearly on each render

**File:** `src/components/map/MapView.tsx:15-21`

**Issue:** For N restaurants and up to 7 tiers with M items each, this is O(N * 7 * M) per render. With the current small dataset this is negligible. Flagged as a quality note for when the dataset grows.

**Fix:** Build a reverse-lookup map once via `useMemo`:

```tsx
const tierById = useMemo(() => {
  const map = new Map<string, Tier>();
  const tiers: Tier[] = ['S', 'A', 'B', 'C', 'D', 'E', 'F'];
  for (const tier of tiers) {
    for (const id of rankings[tier]) map.set(id, tier);
  }
  return map;
}, [rankings]);
// Then: const tier = tierById.get(r.id) ?? null;
```

---

_Reviewed: 2026-04-17_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
