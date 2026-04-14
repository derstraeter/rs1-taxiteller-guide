# Architecture Patterns

**Project:** RS1 Taxiteller Guide
**Domain:** React 18 + TypeScript SPA — interactive map + drag-and-drop tier ranking
**Researched:** 2026-04-14
**Confidence:** HIGH (well-established React patterns, react-leaflet v4 known behaviour, dnd-kit stable API)

---

## Recommended Architecture

### Overview

This is a small, static-data SPA with two independent feature areas (Map, Ranking) that share one data source: 12 restaurant records. There is no server state. The correct mental model is:

```
Static data file (restaurants.ts)
        │
        ▼
AppStateContext  (single React Context)
   ├── restaurants[]         — read-only source of truth
   ├── selectedId            — which restaurant is "active" (drives map + list sync)
   ├── rankings              — tier assignments, persisted to LocalStorage
   └── setSelectedId / setRankings  — only two mutation surfaces
        │
        ├── <MapView>        — reads restaurants[], selectedId; calls setSelectedId
        └── <RankingView>    — reads restaurants[], rankings; calls setRankings
```

No Zustand, no Redux. React Context + `useReducer` is the right tool at this scale (12 items, two mutations, no async). External state management would add setup cost with zero benefit.

---

## Component Tree

```
<App>
  ├── <TabNav>                          # "Karte" | "Ranking" tabs
  │
  ├── [tab === 'map']
  │    └── <MapView>                    # Lazy-loaded (see note below)
  │         ├── <LeafletMap>            # react-leaflet MapContainer + layers
  │         │    ├── <RS1Polyline>      # Polyline along route coordinates
  │         │    └── <RestaurantMarker> # one per restaurant (×12)
  │         │         └── <MarkerPopup> # Popup: name, rating, address, snippet, badge
  │         └── <RestaurantList>        # Scrollable sidebar list
  │              └── <RestaurantCard>   # one per restaurant (×12)
  │
  └── [tab === 'ranking']
       └── <RankingView>
            ├── <DndContext>            # dnd-kit root, owns active drag state
            │    ├── <TierRow> × 7     # S, A, B, C, D, E, F — each a droppable
            │    │    └── <RestaurantChip> × N  — draggable item
            │    └── <UnrankedPool>    # droppable, holds unranked items
            │         └── <RestaurantChip> × M
            └── <ResetButton>          # calls setRankings({}) → all back to pool
```

### Component responsibilities

| Component | Owns | Reads from context | Writes to context |
|-----------|------|--------------------|-------------------|
| `App` | tab state (local useState) | — | — |
| `TabNav` | — | — | — (receives tab/setTab as props) |
| `MapView` | — | `restaurants[]`, `selectedId` | `setSelectedId` |
| `LeafletMap` | Leaflet instance ref | `restaurants[]`, `selectedId` | — |
| `RS1Polyline` | — | — (receives coords as prop) | — |
| `RestaurantMarker` | — | — (receives restaurant as prop) | calls `setSelectedId` on click |
| `MarkerPopup` | — | — (receives restaurant as prop) | — |
| `RestaurantList` | — | `restaurants[]`, `selectedId` | `setSelectedId` |
| `RestaurantCard` | — | — (receives restaurant + isSelected as prop) | calls `setSelectedId` on click |
| `RankingView` | — | `restaurants[]`, `rankings` | `setRankings` |
| `DndContext` | drag lifecycle | — | calls `setRankings` via `onDragEnd` |
| `TierRow` | — | — (receives tier + items as props) | — |
| `UnrankedPool` | — | — (receives items as prop) | — |
| `RestaurantChip` | — | — (receives restaurant as prop) | — |
| `ResetButton` | — | — | `setRankings({})` |

---

## State Management

### Decision: React Context + useReducer

**Verdict: Use React Context with useReducer. Do NOT introduce Zustand for this app.**

Rationale:
- 12 static items, zero API calls, two mutation points — Context overhead is negligible
- Zustand's benefit (avoiding prop drilling in large trees, derived state, middleware) does not apply here
- useReducer makes the two mutations explicit and testable without a library
- Fewer dependencies = faster onboarding and no version-mismatch risk

### AppStateContext shape

```typescript
// src/state/AppStateContext.tsx

type Tier = 'S' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

interface Rankings {
  [restaurantId: string]: Tier; // absent key = unranked
}

interface AppState {
  restaurants: Restaurant[];   // never mutates
  selectedId: string | null;   // drives map centering + list highlight
  rankings: Rankings;          // persisted to LocalStorage
}

type Action =
  | { type: 'SELECT'; id: string | null }
  | { type: 'SET_RANKINGS'; rankings: Rankings };
```

### LocalStorage persistence

Persist `rankings` only. Use a custom hook:

```typescript
// src/hooks/usePersistedRankings.ts
const STORAGE_KEY = 'rs1-taxiteller-rankings';

function usePersistedRankings() {
  const [rankings, setRankings] = useState<Rankings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rankings));
  }, [rankings]);

  return [rankings, setRankings] as const;
}
```

Initialize from LocalStorage on mount (lazy initializer in useState). Write on every `rankings` change via useEffect. The try/catch handles corrupted storage silently.

### tab state

Keep tab state local to `<App>` with simple `useState`. It does not need to be in context — no child other than `TabNav` and the conditional render needs it.

---

## Data Flow

```
restaurants.ts (static array, imported once)
    │
    ▼
AppStateContext.Provider (wraps entire app)
    │
    ├─── MapView
    │       │  reads restaurants[] → renders markers + list
    │       │  reads selectedId → flyTo() + highlights card
    │       └─ writes selectedId ← user clicks marker or list card
    │
    └─── RankingView
            │  reads restaurants[] → renders chips in pool / tiers
            │  reads rankings → places each chip in correct tier or pool
            └─ writes rankings ← dnd-kit onDragEnd, ResetButton
```

There is no circular dependency. Map and Ranking views never write to each other's state. The shared `selectedId` only flows map↔list within the MapView subtree — it does not affect the Ranking view at all.

---

## Leaflet Integration with React (react-leaflet v4)

### Critical integration points

**1. MapContainer is mount-once**

`<MapContainer>` creates the Leaflet map on first render and never re-renders. Do NOT pass changing props directly to `MapContainer`. Use the imperative `useMap()` hook inside child components to respond to state changes.

```typescript
// WRONG: will not re-center when selectedId changes
<MapContainer center={selectedRestaurant.coords} />

// CORRECT: imperative update inside a child component
function MapController({ selectedId }: { selectedId: string | null }) {
  const map = useMap(); // react-leaflet hook, must be inside MapContainer
  useEffect(() => {
    if (selectedId) {
      const r = restaurants.find(r => r.id === selectedId);
      if (r) map.flyTo([r.lat, r.lng], 15, { animate: true, duration: 0.5 });
    }
  }, [selectedId, map]);
  return null; // renders nothing, purely imperative
}
```

Place `<MapController selectedId={selectedId} />` as a direct child of `<MapContainer>`.

**2. CSS must be imported globally**

Leaflet's CSS (`leaflet/dist/leaflet.css`) must be imported in `main.tsx` or `index.css`, not inside a component. Missing this import causes broken tile layers and missing marker icons.

```typescript
// src/main.tsx
import 'leaflet/dist/leaflet.css';
```

**3. Default marker icon asset resolution breaks with Vite**

Leaflet's default marker icons reference image assets via a path that Vite's bundler resolves differently than webpack. Fix at app startup:

```typescript
// src/utils/fixLeafletIcons.ts
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});
```

Import this file once in `main.tsx`. Skip this if using custom SVG markers (recommended for this app's Glassmorphism aesthetic).

**4. MapContainer needs an explicit height**

The containing `<div>` must have a non-zero pixel height. In Tailwind: `h-full` on the container plus ensuring a parent has a fixed height, or `h-[calc(100vh-3.5rem)]` for the map area minus tab bar height.

**5. Lazy-load the MapView**

Leaflet accesses `window` on import — it will throw in SSR contexts and slightly bloats the initial bundle. Use React.lazy:

```typescript
const MapView = React.lazy(() => import('./features/map/MapView'));
```

Wrap in `<Suspense fallback={<MapSkeleton />}>`. For Vite + Vercel this is optional but aligns with the PROJECT.md constraint of "Karte lazy-laden."

**6. Resize handling**

Leaflet's tile layer does not automatically respond to container resize. When the tab switches back to map, call `map.invalidateSize()`:

```typescript
// inside MapController
useEffect(() => {
  map.invalidateSize();
}, []); // runs on mount, which happens when MapView becomes visible
```

If using conditional rendering (`tab === 'map' && <MapView>`), the map remounts on every tab switch — this resets all state including fly-to position. Prefer CSS `display: none` / `visibility: hidden` to keep the map mounted and call `invalidateSize()` on tab return instead. However, for this small app remounting is acceptable and simpler.

---

## dnd-kit Integration

### Tier list data model

```typescript
// Derived at render time from rankings + restaurants:
const tieredItems: Record<Tier | 'unranked', Restaurant[]> = {
  S: [], A: [], B: [], C: [], D: [], E: [], F: [], unranked: []
};
restaurants.forEach(r => {
  const tier = rankings[r.id] ?? 'unranked';
  tieredItems[tier].push(r);
});
```

This is pure derivation — no secondary state. Rankings are the canonical source; the UI derives display from them.

### onDragEnd handler

```typescript
function handleDragEnd(event: DragEndEvent) {
  const { active, over } = event;
  if (!over) return; // dropped outside any droppable

  const restaurantId = active.id as string;
  const targetTier = over.id as Tier | 'unranked';

  setRankings(prev => {
    if (targetTier === 'unranked') {
      const next = { ...prev };
      delete next[restaurantId];
      return next;
    }
    return { ...prev, [restaurantId]: targetTier };
  });
}
```

The droppable `id` for each `<TierRow>` is the tier letter ('S', 'A', etc.) and for `<UnrankedPool>` is the string 'unranked'. The draggable `id` for each `<RestaurantChip>` is `restaurant.id`.

### DndContext sensors

Use PointerSensor with an activation constraint to prevent accidental drags on mobile scroll:

```typescript
const sensors = useSensors(
  useSensor(PointerSensor, {
    activationConstraint: { distance: 8 }, // px before drag activates
  }),
  useSensor(KeyboardSensor, {
    coordinateGetter: sortableKeyboardCoordinates,
  })
);
```

---

## Directory Structure

```
src/
├── main.tsx                      # Entry: imports leaflet CSS, icon fix, renders App
├── App.tsx                       # Tab state, lazy boundary for MapView, Context provider
│
├── data/
│   └── restaurants.ts            # Static array of 12 Restaurant objects + RS1 route coords
│
├── types/
│   └── index.ts                  # Restaurant, Tier, Rankings, AppState types
│
├── state/
│   ├── AppStateContext.tsx        # createContext, AppStateProvider, useAppState hook
│   └── appReducer.ts             # Pure reducer: SELECT, SET_RANKINGS actions
│
├── hooks/
│   └── usePersistedRankings.ts   # LocalStorage read/write for rankings
│
├── utils/
│   └── fixLeafletIcons.ts        # One-time Leaflet default icon patch for Vite
│
├── features/
│   ├── map/
│   │   ├── MapView.tsx           # Layout: LeafletMap + RestaurantList side by side
│   │   ├── LeafletMap.tsx        # MapContainer, TileLayer, markers, MapController
│   │   ├── MapController.tsx     # useMap() imperative controller (flyTo, invalidateSize)
│   │   ├── RS1Polyline.tsx       # react-leaflet Polyline for the route
│   │   ├── RestaurantMarker.tsx  # Marker + Popup per restaurant
│   │   ├── MarkerPopup.tsx       # Popup content: name, rating, address, snippet, badge
│   │   ├── RestaurantList.tsx    # Scrollable list panel
│   │   └── RestaurantCard.tsx    # Single list item, highlights when selected
│   │
│   └── ranking/
│       ├── RankingView.tsx       # DndContext + TierRows + UnrankedPool + ResetButton
│       ├── TierRow.tsx           # useDroppable, renders tier label + chips
│       ├── UnrankedPool.tsx      # useDroppable, renders all unranked chips
│       └── RestaurantChip.tsx    # useDraggable, renders restaurant name/image chip
│
└── components/
    └── TabNav.tsx                # Shared tab bar component
```

---

## Suggested Build Order

Dependencies flow bottom-up: data → types → state → features.

### Phase 1 — Foundation (no visible UI needed)

1. `src/types/index.ts` — define `Restaurant`, `Tier`, `Rankings`
2. `src/data/restaurants.ts` — populate all 12 restaurants + RS1 route coordinates
3. `src/state/appReducer.ts` — pure reducer, fully testable in isolation
4. `src/hooks/usePersistedRankings.ts` — LocalStorage hook
5. `src/state/AppStateContext.tsx` — Context + Provider wiring

**Rationale:** Everything else depends on types and data. Getting these right first prevents downstream churn.

### Phase 2 — Map Feature

6. `src/utils/fixLeafletIcons.ts` + `main.tsx` CSS import
7. `MapController.tsx` — imperative map control (simplest Leaflet component)
8. `RS1Polyline.tsx` — static Polyline
9. `RestaurantMarker.tsx` + `MarkerPopup.tsx`
10. `LeafletMap.tsx` — assembles MapContainer with all children
11. `RestaurantList.tsx` + `RestaurantCard.tsx` — sidebar list with selection
12. `MapView.tsx` — layout wrapper

**Rationale:** MapController must exist before LeafletMap can work with selectedId. Markers before the full map assembly.

### Phase 3 — Ranking Feature

13. `RestaurantChip.tsx` — draggable atom
14. `TierRow.tsx` + `UnrankedPool.tsx` — droppables
15. `RankingView.tsx` — DndContext + onDragEnd wiring + ResetButton

**Rationale:** dnd-kit droppables can be built before the full context is wired; chips render independently.

### Phase 4 — App Shell + Styling

16. `TabNav.tsx`
17. `App.tsx` — tab routing, lazy boundary, Provider
18. Tailwind Glassmorphism tokens and responsive layout polish

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Storing derived data as state

**What:** Keeping a `tieredRestaurants` array in state alongside `rankings`.
**Why bad:** Creates sync problems — which is the truth? Causes stale-state bugs on reset.
**Instead:** Derive `tieredItems` from `rankings + restaurants[]` at render time. Derivation is free at 12 items.

### Anti-Pattern 2: Passing `map` instance via Context

**What:** Storing the Leaflet `Map` instance in React Context to allow any component to call `flyTo`.
**Why bad:** Leaflet's `Map` is a mutable class instance. Storing it in React state triggers unnecessary re-renders and can cause double-initialization.
**Instead:** Use `MapController` (a render-null child of `MapContainer`) that reads `selectedId` from Context and calls `map.flyTo()` imperatively via `useMap()`. The map never leaves the Leaflet subtree.

### Anti-Pattern 3: Re-creating DndContext on every re-render

**What:** Defining sensor config, onDragEnd, and DndContext inline in `RankingView` without memoization.
**Why bad:** With 12 draggable items, each re-render reattaches all event listeners — visible jank during drag.
**Instead:** Memoize sensors with `useSensors` (already returns stable reference). Define `handleDragEnd` with `useCallback`.

### Anti-Pattern 4: Rendering MapView always (even when tab is hidden) without invalidateSize

**What:** Keeping `<MapView>` always mounted (for performance) but not calling `map.invalidateSize()` after it becomes visible.
**Why bad:** Leaflet renders tiles for a zero-size container when first mounted invisible. The map appears grey/blank after switching tabs.
**Instead:** Either (a) remount on tab switch (simplest — acceptable for this app size), or (b) keep mounted with `visibility: hidden`, and fire `map.invalidateSize()` on tab-return via a `useEffect` that watches tab state.

### Anti-Pattern 5: Importing Leaflet in SSR-unsafe way

**What:** Top-level `import L from 'leaflet'` in a component that is NOT inside the lazy boundary.
**Why bad:** Leaflet reads `window` at module evaluation time. If this runs in a non-browser context (e.g. Vite SSR, Vitest with jsdom misconfiguration) it throws.
**Instead:** Keep all Leaflet imports inside the lazy-loaded `MapView` subtree. The `fixLeafletIcons` util is the only exception — import it in `main.tsx` where browser environment is guaranteed.

---

## Scalability Considerations

This is a personal hobby project with 12 static items. No scalability concern applies. If the restaurant count ever grew significantly (>200), the derivation of `tieredItems` and marker rendering would both warrant memoization (`useMemo`). At 12 items, this is premature.

---

## Sources

- react-leaflet v4 documentation (react-leaflet.com) — MapContainer lifecycle, useMap hook, render-null child pattern — MEDIUM confidence (verified against known API, WebSearch unavailable)
- dnd-kit documentation (dndkit.com) — DndContext, useDroppable, useDraggable, PointerSensor — MEDIUM confidence
- React 18 documentation — useReducer, Context, lazy/Suspense — HIGH confidence
- Leaflet default icon + Vite breakage — HIGH confidence (well-documented community issue, multiple known workarounds)
- LocalStorage + useState lazy initializer pattern — HIGH confidence (React official docs)
