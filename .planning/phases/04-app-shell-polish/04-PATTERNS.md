# Phase 4: App Shell & Polish - Pattern Map

**Mapped:** 2026-04-17
**Files analyzed:** 6 new/modified files
**Analogs found:** 6 / 6

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/components/shell/AppShell.tsx` | component (root/container) | event-driven | `src/components/ranking/RankingView.tsx` | role-match |
| `src/components/shell/TabNav.tsx` | component (presentational) | request-response | `src/components/restaurants/RestaurantListItem.tsx` | partial-match |
| `src/components/map/MapView.tsx` (modify) | component | request-response | `src/components/map/MapController.tsx` | exact (same file family) |
| `src/components/map/MapController.tsx` (modify) | component (imperative hook) | request-response | `src/components/map/MapController.tsx` | exact (modify in place) |
| `src/App.tsx` (modify) | config/entry | request-response | `src/App.tsx` | exact (modify in place) |
| `vercel.json` + `netlify.toml` (new) | config | — | none in codebase | no-analog |

---

## Pattern Assignments

### `src/components/shell/AppShell.tsx` (component/root, event-driven)

**Analog:** `src/components/ranking/RankingView.tsx`

**Imports pattern** (RankingView.tsx lines 1-11):
```tsx
// src/components/ranking/RankingView.tsx lines 1-11
import { useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useAppState } from '@/context/AppContext';
import type { UserRankings } from '@/types';
import { TIERS } from '@/data/restaurants';
import { TierRow } from './TierRow';
import { UnrankedPool } from './UnrankedPool';
import { RestaurantCard } from './RestaurantCard';
```

Adapt for AppShell — replace dnd-kit imports with `lazy`, `Suspense`, `useState`; cross-directory siblings use `@/`:
```tsx
import { lazy, Suspense, useState } from 'react';
import { TabNav } from './TabNav';
import { MapSkeleton } from '@/components/map/MapSkeleton';
import { RankingView } from '@/components/ranking/RankingView';
```

**Root container pattern** (RankingView.tsx line 86):
```tsx
// src/components/ranking/RankingView.tsx line 86
<div className="min-h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 overflow-y-auto">
```

AppShell owns this gradient in Phase 4. Copy the gradient classes onto AppShell's root div; remove `overflow-y-auto` at the shell level (each child manages its own overflow):
```tsx
<div className="min-h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
```

**useState tab pattern** (RankingView.tsx line 26 — existing useState example in same codebase):
```tsx
// src/components/ranking/RankingView.tsx line 26
const [activeId, setActiveId] = useState<string | null>(null);
```

Copy this typed useState pattern for tab state:
```tsx
type Tab = 'karte' | 'ranking';
const [activeTab, setActiveTab] = useState<Tab>('karte');
```

**CSS display toggle pattern** — no existing analog in the codebase; use the pattern from RESEARCH.md Architecture Section:
```tsx
// Content area with pt-12 to clear fixed h-12 TabNav
<div className="pt-12">
  {/* MapView: block when active, hidden when not — preserves Leaflet instance */}
  <div className={activeTab === 'karte' ? 'block h-[calc(100vh-3rem)]' : 'hidden'}>
    <Suspense fallback={<MapSkeleton />}>
      <MapView isVisible={activeTab === 'karte'} />
    </Suspense>
  </div>
  {/* RankingView: block when active, hidden when not */}
  <div className={activeTab === 'ranking' ? 'block' : 'hidden'}>
    <RankingView />
  </div>
</div>
```

**Critical:** Use `className={condition ? 'block' : 'hidden'}` NOT `{condition && <Component />}`. Conditional rendering unmounts RankingView (losing DnD state) and destroys the Leaflet map instance (causing grey tiles).

**React.lazy pattern** — no existing analog; MapView already has `export default` (MapView.tsx line 13 — verified):
```tsx
const MapView = lazy(() => import('@/components/map/MapView'));
```

**Accessibility pattern** (RankingView.tsx line 15 — `role="region"` on TierRow; UI-SPEC Accessibility section):
```tsx
// TabNav uses role="navigation" — view wrappers use role="tabpanel"
<div role="tabpanel" aria-hidden={activeTab !== 'karte'} className={...}>
```

---

### `src/components/shell/TabNav.tsx` (component/presentational, request-response)

**Analog:** `src/components/restaurants/RestaurantListItem.tsx` — closest existing presentational component with conditional active/inactive visual states and interactive classes.

**Imports pattern** (RestaurantListItem.tsx lines 1-4):
```tsx
// src/components/restaurants/RestaurantListItem.tsx lines 1-2
import { useAppState } from '@/context/AppContext';
import type { Restaurant } from '@/types';
```

TabNav is purely props-driven — no context or data imports needed:
```tsx
type Tab = 'karte' | 'ranking';

interface TabNavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}
```

**Conditional class array-join pattern** (RestaurantListItem.tsx lines 15-23 — the project's established pattern):
```tsx
// src/components/restaurants/RestaurantListItem.tsx lines 15-23
className={[
  'flex items-center gap-3 px-4 py-3 cursor-pointer min-h-[44px] rounded-xl',
  'bg-white/10 backdrop-blur-md border border-white/20 shadow-md',
  'transition-all duration-150',
  isSelected
    ? 'border-l-[3px] border-[#38D9A9] bg-white/20 pl-[13px] shadow-lg'
    : 'border-l-[3px] border-white/20 hover:bg-white/15 hover:shadow-lg',
].join(' ')}
```

Copy this pattern for tab button active/inactive states:
```tsx
className={[
  'px-4 py-2 text-base font-semibold rounded-t-lg transition-colors duration-150',
  activeTab === tab
    ? 'text-white border-b-2 border-[#38D9A9]'
    : 'text-white/50 hover:text-white/80',
].join(' ')}
```

**glass-nav class** (src/styles/glass.css lines 12-15 — already defined, use directly):
```css
/* src/styles/glass.css lines 12-15 */
.glass-nav {
  @apply bg-white/10 backdrop-blur-md border-b border-white/20 shadow-md;
}
```

Use `glass-nav` on the `<nav>` element without any new CSS.

**Fixed positioning pattern** — no existing analog (TabNav is the project's first fixed element). Use UI-SPEC layout contract:
```tsx
<nav
  role="navigation"
  aria-label="Hauptnavigation"
  className="fixed top-0 left-0 right-0 z-50 glass-nav flex items-center gap-1 px-4 h-12"
>
```

**Accessibility ARIA pattern** (RestaurantListItem.tsx lines 29-30):
```tsx
// src/components/restaurants/RestaurantListItem.tsx lines 28-30
role="button"
aria-pressed={isSelected}
```

Adapt for tab semantics (UI-SPEC Accessibility section):
```tsx
<div role="tablist" className="flex items-center gap-1">
  <button
    key={tab}
    type="button"
    role="tab"
    aria-selected={activeTab === tab}
    onClick={() => onTabChange(tab)}
    ...
  >
```

**Map-over-tabs pattern** (TierRow.tsx line 24 — `TIERS.map` precedent):
```tsx
// src/components/ranking/TierRow.tsx line 24 — map over constant array
{items.map(id => <RestaurantCard key={id} id={id} />)}
```

Apply same approach for the two tabs:
```tsx
{(['karte', 'ranking'] as const).map((tab) => (
  <button key={tab} ...>
    {tab === 'karte' ? 'Karte' : 'Ranking'}
  </button>
))}
```

---

### `src/components/map/MapView.tsx` (modify — add `isVisible` prop)

**Analog:** `src/components/map/MapView.tsx` itself — modify in place.

**Current signature** (MapView.tsx line 13 — verified):
```tsx
// src/components/map/MapView.tsx line 13
export default function MapView() {
```

Add `isVisible` prop and forward to `MapController`. Minimal diff:
```tsx
interface MapViewProps {
  isVisible?: boolean;
}

export default function MapView({ isVisible }: MapViewProps) {
  // ... existing code unchanged ...
}
```

**MapController child pattern** (MapView.tsx line 60 — existing usage):
```tsx
// src/components/map/MapView.tsx line 60
<MapController markerRefs={markerRefs} />
```

Extend by forwarding `isVisible`:
```tsx
<MapController markerRefs={markerRefs} isVisible={isVisible} />
```

No other changes to MapView.tsx. The `export default` must remain (required by `React.lazy`).

---

### `src/components/map/MapController.tsx` (modify — add `invalidateSize` + rAF)

**Analog:** `src/components/map/MapController.tsx` itself — modify in place.

**Current interface and useEffect pattern** (MapController.tsx lines 8-30):
```tsx
// src/components/map/MapController.tsx lines 8-30
interface MapControllerProps {
  markerRefs: React.MutableRefObject<Map<string, L.Marker>>;
}

export function MapController({ markerRefs }: MapControllerProps) {
  const map = useMap();
  const { selectedId } = useAppState();
  const prevIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!selectedId || selectedId === prevIdRef.current) return;
    prevIdRef.current = selectedId;

    const restaurant = RESTAURANTS.find(r => r.id === selectedId);
    if (!restaurant) return;

    map.flyTo([restaurant.coordinates.lat, restaurant.coordinates.lon], 14);

    map.once('moveend', () => {
      const marker = markerRefs.current.get(selectedId);
      marker?.openPopup();
    });
  }, [selectedId, map, markerRefs]);

  return null;
}
```

Extend the interface and add a second `useEffect` for `invalidateSize`. Do NOT modify the existing `useEffect`:
```tsx
interface MapControllerProps {
  markerRefs: React.MutableRefObject<Map<string, L.Marker>>;
  isVisible?: boolean;  // ADD this prop
}

export function MapController({ markerRefs, isVisible }: MapControllerProps) {
  const map = useMap();
  // ... existing selectedId state and prevIdRef unchanged ...

  // existing useEffect unchanged
  useEffect(() => { /* ... existing flyTo logic ... */ }, [selectedId, map, markerRefs]);

  // NEW: UX-04 — invalidateSize when map becomes visible after tab switch
  useEffect(() => {
    if (!isVisible) return;
    requestAnimationFrame(() => {
      map.invalidateSize();
    });
  }, [isVisible, map]);

  return null;
}
```

**Why `requestAnimationFrame`** (RESEARCH.md Pitfall 1): CSS `display: block` flip is synchronous but the browser has not performed layout yet at that moment. `requestAnimationFrame` defers `invalidateSize` until after the next paint, when Leaflet can measure the container's actual pixel dimensions. Without rAF, `invalidateSize` reads zero-size and does nothing — grey tiles appear.

**`useMap()` access pattern** (MapController.tsx line 13 — already in place):
```tsx
// src/components/map/MapController.tsx line 13
const map = useMap();
```

This hook is only valid inside a child of `<MapContainer>`. `MapController` is already that child — do not attempt to call `useMap()` from `AppShell` (it lives outside `MapContainer`'s context).

---

### `src/App.tsx` (modify — final Phase 4 wiring)

**Analog:** `src/App.tsx` itself — modify in place.

**Current Phase 3 temporary wiring** (App.tsx lines 1-16):
```tsx
// src/App.tsx lines 1-16 (current Phase 3 state)
import { AppContextProvider } from '@/context/AppContext';
import { RankingView } from '@/components/ranking/RankingView';

function App() {
  return (
    <AppContextProvider>
      <RankingView />
    </AppContextProvider>
  );
}

export default App;
```

**Phase 4 target** — replace `RankingView` with `AppShell`; keep `AppContextProvider` wrapper intact:
```tsx
import { AppContextProvider } from '@/context/AppContext';
import { AppShell } from '@/components/shell/AppShell';

function App() {
  return (
    <AppContextProvider>
      <AppShell />
    </AppContextProvider>
  );
}

export default App;
```

**Import path convention** (App.tsx lines 5-6 — existing `@/` alias usage):
```tsx
// src/App.tsx lines 5-6
import { AppContextProvider } from '@/context/AppContext';
import { RankingView } from '@/components/ranking/RankingView';
```

Use `@/components/shell/AppShell` following the same `@/` convention.

---

### `src/components/ranking/RankingView.tsx` (modify — remove owned background)

**Analog:** `src/components/ranking/RankingView.tsx` itself — targeted single-line change.

**Current root div** (RankingView.tsx line 86):
```tsx
// src/components/ranking/RankingView.tsx line 86
<div className="min-h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 overflow-y-auto">
```

**Phase 4 target** — strip the background gradient (AppShell now owns it); keep `overflow-y-auto`:
```tsx
<div className="overflow-y-auto">
```

This is a mandatory change. If the gradient remains on both `AppShell` (root) and `RankingView`, the Ranking tab will double-apply the gradient and produce a visually incorrect result. No other lines in `RankingView.tsx` require changes.

---

### `vercel.json` (new — project root)

**No codebase analog.** Standard SPA rewrite pattern for Vercel static hosting.

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

File lives at `/vercel.json` (same level as `package.json`). This prevents 404 errors when users navigate directly to any path that Vite's client-side router would handle.

---

### `netlify.toml` (new — project root)

**No codebase analog.** Standard SPA redirect pattern for Netlify static hosting.

```toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

File lives at `/netlify.toml` (same level as `package.json`). The `status = 200` is required — a 301/302 redirect would cause the browser to reload index.html with a URL change rather than serving it for the original path.

---

## Shared Patterns

### Conditional class composition (array-join) — DO NOT use clsx or cn()
**Source:** `src/components/restaurants/RestaurantListItem.tsx` lines 15-23
**Apply to:** `TabNav.tsx` tab buttons, any future conditional classes in `AppShell.tsx`
```tsx
className={[
  'always-applied-base-classes',
  'second-group-of-base-classes',
  condition ? 'classes-when-true' : 'classes-when-false',
].join(' ')}
```
`clsx` and `cn()` are not installed. This array-join is the project's established and only pattern for conditional Tailwind classes. Verified in Phase 3 PATTERNS.md.

### Path alias convention
**Source:** All existing files — every cross-directory import uses `@/`
**Apply to:** `AppShell.tsx`, `TabNav.tsx`, and all modified files
```tsx
import { ... } from '@/context/AppContext';      // context
import { ... } from '@/components/map/MapView';  // cross-directory component
import { ... } from '@/components/ranking/RankingView'; // cross-directory component
import { ... } from './TabNav';                  // same-directory sibling (relative)
```
Use `@/` for all cross-directory imports; use `./` for same-directory siblings only.

### Background gradient ownership
**Source:** `src/components/ranking/RankingView.tsx` line 86 (being transferred to AppShell)
**Apply to:** `AppShell.tsx` root container only — remove from `RankingView.tsx`
```tsx
className="min-h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900"
```
In Phase 4, `AppShell` is the single owner of the full-screen background. `RankingView` must not re-declare it.

### Glass utility classes
**Source:** `src/styles/glass.css` lines 5-15
**Apply to:** `TabNav.tsx` nav element (`glass-nav`); no new CSS needed
```css
/* src/styles/glass.css lines 5-10 */
.glass-card {
  @apply bg-white/15 backdrop-blur-md border border-white/20 rounded-xl shadow-lg;
}

/* src/styles/glass.css lines 12-15 */
.glass-nav {
  @apply bg-white/10 backdrop-blur-md border-b border-white/20 shadow-md;
}
```
Use `.glass-nav` directly on the TabNav `<nav>` element. Use `.glass-card` for any panel containers. Do not inline these styles — the classes are already defined and used project-wide.

### Accent color token
**Source:** `src/components/restaurants/RestaurantListItem.tsx` line 21; `src/components/ranking/RestaurantCard.tsx` lines 46-48
**Apply to:** `TabNav.tsx` active tab underline
```tsx
// Active accent: border-[#38D9A9] — same teal used for Taxiteller badge and selected list item
'border-b-2 border-[#38D9A9]'
```
`#38D9A9` is the project-wide accent color. In Phase 4 it is repurposed as the active tab underline indicator.

### useEffect with dependency array
**Source:** `src/components/map/MapController.tsx` lines 17-30
**Apply to:** `MapController.tsx` new `invalidateSize` effect
```tsx
// src/components/map/MapController.tsx lines 17-30
useEffect(() => {
  if (!selectedId || selectedId === prevIdRef.current) return;
  // ... logic ...
}, [selectedId, map, markerRefs]);
```
Copy this pattern: early-return guard first, then logic, then dependency array with all referenced variables. The new `invalidateSize` effect follows the same structure with `[isVisible, map]` as dependencies.

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `vercel.json` | config | — | No deployment config files exist in the project; static SPA rewrite pattern sourced from platform documentation |
| `netlify.toml` | config | — | No deployment config files exist in the project; static SPA rewrite pattern sourced from platform documentation |

Both files are static configuration — no code patterns to copy. Content is locked by RESEARCH.md Pattern 5 (standard platform SPA conventions).

---

## Metadata

**Analog search scope:** `src/components/`, `src/context/`, `src/hooks/`, `src/data/`, `src/styles/`, `src/App.tsx`, `.planning/phases/03-ranking-feature/03-PATTERNS.md`
**Files scanned:** 17 source files (all `.ts`/`.tsx` in project) + prior PATTERNS.md
**Pattern extraction date:** 2026-04-17
