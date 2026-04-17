---
phase: 04-app-shell-polish
reviewed: 2026-04-17T00:00:00Z
depth: standard
files_reviewed: 8
files_reviewed_list:
  - netlify.toml
  - src/App.tsx
  - src/components/map/MapController.tsx
  - src/components/map/MapView.tsx
  - src/components/ranking/RankingView.tsx
  - src/components/shell/AppShell.tsx
  - src/components/shell/TabNav.tsx
  - vercel.json
findings:
  critical: 0
  warning: 4
  info: 3
  total: 7
status: issues_found
---

# Phase 04: Code Review Report

**Reviewed:** 2026-04-17T00:00:00Z
**Depth:** standard
**Files Reviewed:** 8
**Status:** issues_found

## Summary

Eight files covering the app shell, tab navigation, map components, and deployment configuration were reviewed. The architecture is clean: lazy-loading of `MapView`, the `MapController` invalidate-size fix, and `DndContext` drag handling are all correctly implemented. No security vulnerabilities or data-loss bugs were found.

Four warnings were identified: a layout overflow that will cause the map tab panel to exceed the viewport height, a missing `aria-controls` / `aria-labelledby` linkage that makes the tab ARIA pattern incomplete, an unguarded access to `active.data.current?.sortable.containerId` that can silently produce `undefined` when a non-sortable item is dragged, and a `requestAnimationFrame` call inside `useEffect` that is not cancelled on cleanup. Three informational items cover duplicate `Tab` type declarations, a missing `tabIndex` on tab buttons, and a minor JSX indentation inconsistency.

## Warnings

### WR-01: Map tab panel overflows viewport — `h-full` inside `pt-16 h-full` causes scroll

**File:** `src/components/shell/AppShell.tsx:19-23`

**Issue:** The outer wrapper has `h-screen` + `overflow-hidden`. The inner wrapper is `pt-16 h-full`, which makes it `100vh + 64px` tall — 64 px taller than its parent. The flex child (`flex h-full`) inherits the same inflated height. This causes the Leaflet map container to be taller than the visible viewport; the bottom 64 px of the map is hidden behind the padding and the `overflow-hidden` clips it. The symptom is that the map tile row at the very bottom is always cut off and the bottom strip of popups may be unreachable.

**Fix:** Replace `pt-16 h-full` with `h-[calc(100vh-4rem)]` (where `4rem` matches the `pt-16` / tab nav clearance), so the inner container height is computed correctly:

```tsx
// Before
<div className="pt-16 h-full">

// After
<div className="h-[calc(100vh-4rem)]">
```

---

### WR-02: ARIA tab pattern is incomplete — missing `aria-controls` and `aria-labelledby`

**File:** `src/components/shell/TabNav.tsx:20-30` and `src/components/shell/AppShell.tsx:21-38`

**Issue:** The `role="tab"` buttons have `aria-selected` but no `aria-controls` linking them to their panels. The `role="tabpanel"` divs have no `id` and no `aria-labelledby` pointing back to their tab. Screen readers cannot programmatically associate a tab with its panel, making the navigation non-functional for assistive technology despite the correct roles being present.

**Fix:** Add matching `id` / `aria-controls` / `aria-labelledby` attributes:

```tsx
// TabNav.tsx — add aria-controls to each button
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
```

---

### WR-03: Unsafe cast of `active.data.current?.sortable.containerId` — can silently become `undefined`

**File:** `src/components/ranking/RankingView.tsx:46`

**Issue:** `active.data.current?.sortable.containerId` is cast to `string` unconditionally. If a non-sortable element somehow becomes a drag source (e.g., the `DragOverlay` ghost itself, or a future item that is draggable but not inside a `SortableContext`), `active.data.current` is `undefined` or the `sortable` sub-key is absent. The cast silently produces `undefined as string`, and `resolveContainer` then falls through to the default `'unranked'` — potentially moving an item to the wrong container without any visible error.

**Fix:** Guard against the missing data before proceeding with the move:

```tsx
function handleDragEnd(event: DragEndEvent) {
  const { active, over } = event;
  setActiveId(null);
  if (!over) return;

  const draggedId = active.id as string;
  const overId = over.id as string;
  const sourceContainer = active.data.current?.sortable?.containerId as string | undefined;

  if (!sourceContainer) return; // not a sortable item — bail out safely

  const destContainer = resolveContainer(overId, rankings);
  // ... rest of logic unchanged
}
```

Note: `setActiveId(null)` is moved before the early returns so the overlay is always cleared even when bailing out early.

---

### WR-04: `requestAnimationFrame` not cancelled on cleanup in `MapController`

**File:** `src/components/map/MapController.tsx:35-39`

**Issue:** When `isVisible` changes and the component unmounts (or `isVisible` flips again quickly during a fast tab switch), the queued `requestAnimationFrame` callback still fires and calls `map.invalidateSize()` on a potentially unmounted or stale map instance. In React Strict Mode (dev) this is triggered twice, and during rapid tab toggling it can call `invalidateSize` after the map container is hidden, which may produce a Leaflet console warning.

**Fix:** Cancel the frame request on cleanup:

```tsx
useEffect(() => {
  if (!isVisible) return;
  const frameId = requestAnimationFrame(() => {
    map.invalidateSize();
  });
  return () => cancelAnimationFrame(frameId);
}, [isVisible, map]);
```

---

## Info

### IN-01: Duplicate `Tab` type declaration

**File:** `src/components/shell/TabNav.tsx:2` and `src/components/shell/AppShell.tsx:10`

**Issue:** The `type Tab = 'karte' | 'ranking'` literal union is declared independently in both files. If a third tab is added, both declarations must be updated in sync. A mismatch would not cause a runtime error (both files use their own local type) but would be confusing and is a maintainability hazard.

**Fix:** Extract the type to a shared location (e.g., `src/types/index.ts` or a new `src/types/shell.ts`) and import it in both files.

---

### IN-02: Tab buttons missing `tabIndex` management

**File:** `src/components/shell/TabNav.tsx:20-30`

**Issue:** The WAI-ARIA Tabs pattern requires that only the active tab be in the tab order (`tabIndex={0}`) and inactive tabs use `tabIndex={-1}`, with arrow-key navigation moving focus between tabs. Currently all buttons are in the natural tab order simultaneously, which is technically functional but deviates from the expected keyboard UX for a `role="tablist"`.

**Fix:** Add `tabIndex` and arrow-key `onKeyDown` handling:

```tsx
tabIndex={activeTab === tab ? 0 : -1}
```

Arrow-key navigation is the fuller fix, but at minimum the `tabIndex` differentiation removes the tab-order deviation.

---

### IN-03: JSX indentation inconsistency in `MapView.tsx`

**File:** `src/components/map/MapView.tsx:54-56`

**Issue:** The `<Marker>` JSX element is not indented to match the surrounding `return (` block indentation level, while `<MapContainer>` and `<TileLayer>` are. The `return` of the `.map()` callback is at the same indentation level as the `<Marker>` open tag, which is non-standard.

**Fix:** Align `<Marker>` to be indented one level inside the `return (`:

```tsx
{RESTAURANTS.map(r => {
  const tier = getTierForRestaurant(r.id, rankings);
  return (
    <Marker
      key={r.id}
      ...
    >
      ...
    </Marker>
  );
})}
```

---

_Reviewed: 2026-04-17T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
