# Phase 02: Map Feature — Pattern Map

**Mapped:** 2026-04-14
**Files analyzed:** 7 new/modified files
**Analogs found:** 7 / 7

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/App.tsx` | component (root layout) | request-response | `src/App.tsx` (current) | exact — modify existing |
| `src/components/map/MapView.tsx` | component | event-driven | `src/context/AppContext.tsx` | partial (context consumer pattern) |
| `src/components/map/MapController.tsx` | component (render-null controller) | event-driven | `src/hooks/useRankings.ts` | role-match (useReducer + useEffect pattern) |
| `src/components/map/MapSkeleton.tsx` | component (fallback UI) | request-response | `src/App.tsx` | role-match (div + className pattern) |
| `src/components/restaurants/RestaurantList.tsx` | component (container) | request-response | `src/context/AppContext.tsx` | partial (context consumer + children render) |
| `src/components/restaurants/RestaurantListItem.tsx` | component (list item) | event-driven | `src/context/AppContext.tsx` | partial (selectRestaurant dispatch pattern) |
| `src/styles/glass.css` | config (CSS) | — | `src/styles/glass.css` (current) | exact — extend existing |

---

## Pattern Assignments

### `src/App.tsx` (root layout, request-response)

**Analog:** `src/App.tsx` (current file — replace body, keep provider wrapper)

**Current structure to preserve** (`src/App.tsx` lines 1–14):
```typescript
// src/App.tsx
import { AppContextProvider } from '@/context/AppContext';

function App() {
  return (
    <AppContextProvider>
      {/* replace inner div with responsive split layout */}
    </AppContextProvider>
  );
}

export default App;
```

**Imports pattern to add** (at top of file):
```typescript
import React, { Suspense, lazy } from 'react';
import { AppContextProvider } from '@/context/AppContext';
import { MapSkeleton } from '@/components/map/MapSkeleton';
import { RestaurantList } from '@/components/restaurants/RestaurantList';

const MapView = lazy(() => import('@/components/map/MapView'));
```

**Responsive split layout pattern** (replace the current inner div):
```tsx
<AppContextProvider>
  <div className="flex flex-col lg:flex-row h-screen w-full">
    {/* Map column: 50vh on mobile, full height at lg+ */}
    <div className="h-[50vh] lg:h-full w-full lg:w-[60%] relative flex-none">
      <Suspense fallback={<MapSkeleton />}>
        <MapView />
      </Suspense>
    </div>
    {/* Sidebar column: scrollable, fills remaining space */}
    <div className="flex-1 lg:w-[40%] h-full flex flex-col overflow-hidden">
      <RestaurantList />
    </div>
  </div>
</AppContextProvider>
```

**Background gradient** — keep the existing gradient class from `src/App.tsx` line 7 on the root container if desired, or omit since map/sidebar fill the viewport. The gradient is visible only if content does not fill 100% of the screen:
```tsx
// Current background class from App.tsx line 7 — only needed as outer wrapper
className="bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900"
```

---

### `src/components/map/MapView.tsx` (component, event-driven)

**Analog:** `src/context/AppContext.tsx` (context consumer) + `src/data/restaurants.ts` (data import)

**Imports pattern** (lines 1–10 of new file):
```typescript
import { useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { RESTAURANTS } from '@/data/restaurants';
import { MapController } from './MapController';
import type { Restaurant } from '@/types';
```

Note: No `useAppState` import here — `MapView` is layout-only; `MapController` handles state reads.

**Module-level constants pattern** (prevents MapContainer immutability pitfall — RESEARCH.md Pitfall 6):
```typescript
// Module-level — not inside the component function
const MAP_CENTER: [number, number] = [51.54, 7.23];
const MAP_ZOOM = 10;
```

**Marker ref map pattern** (`src/context/AppContext.tsx` lines 26–27 shows useReducer initialization — same idiom for useRef initialization):
```typescript
export default function MapView() {
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());

  const polylinePositions: [number, number][] = [...RESTAURANTS]
    .sort((a, b) => a.coordinates.lon - b.coordinates.lon)
    .map(r => [r.coordinates.lat, r.coordinates.lon]);
```

**Core MapContainer + children pattern**:
```tsx
  return (
    <MapContainer
      center={MAP_CENTER}
      zoom={MAP_ZOOM}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {RESTAURANTS.map(r => (
        <Marker
          key={r.id}
          position={[r.coordinates.lat, r.coordinates.lon]}
          ref={(marker) => {
            if (marker) markerRefs.current.set(r.id, marker);
            else markerRefs.current.delete(r.id);
          }}
          eventHandlers={{ click: () => selectRestaurant(r.id) }}
        >
          <Popup minWidth={220} maxWidth={280}>
            {/* Popup content — see Popup Content pattern below */}
          </Popup>
        </Marker>
      ))}
      <Polyline positions={polylinePositions} />
      <MapController markerRefs={markerRefs} />
    </MapContainer>
  );
}
```

**Popup content pattern** (from RESEARCH.md lines 406–427, UI-SPEC Popup Content Contract):
```tsx
<Popup minWidth={220} maxWidth={280}>
  <div style={{ color: 'white' }}>
    <h3 className="text-base font-semibold leading-tight text-white">{r.name}</h3>
    <p className="text-sm font-normal text-white/70">{r.city} · {r.address}</p>
    <p>
      <span className="text-[#FFA94D]">★</span>
      <span className="text-white/80 text-sm"> {r.rating}</span>
    </p>
    <p className="text-sm text-white/60 italic" style={{
      overflow: 'hidden',
      display: '-webkit-box',
      WebkitLineClamp: 2,
      WebkitBoxOrient: 'vertical',
    }}>{r.reviewMention}</p>
    {r.hasTaxitellerMention && (
      <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-[#38D9A9]/20 text-[#38D9A9] border border-[#38D9A9]/40">
        Taxiteller
      </span>
    )}
  </div>
</Popup>
```

---

### `src/components/map/MapController.tsx` (render-null controller, event-driven)

**Analog:** `src/hooks/useRankings.ts` — closest pattern for "watch external state + perform side effect via useEffect + useCallback"

**useEffect + prevRef guard pattern** (mirrors `useRankings.ts` lines 49–53 where `useCallback` prevents re-runs on unchanged values; here `prevIdRef` serves the same deduplication role):

```typescript
import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { useAppState } from '@/context/AppContext';
import { RESTAURANTS } from '@/data/restaurants';
import type L from 'leaflet';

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

**Context consumption pattern** — copy from `src/context/AppContext.tsx` lines 48–54 (the `useAppState` hook pattern):
```typescript
// Consumer pattern (from AppContext.tsx lines 48–54)
const { selectedId } = useAppState();
// useAppState() throws if used outside AppContextProvider — same guard applies here
```

---

### `src/components/map/MapSkeleton.tsx` (fallback UI component, request-response)

**Analog:** `src/App.tsx` lines 7–9 (div with className pattern — same structural template)

**Pattern** — simple div, no state, no imports beyond React (implicit in React 17+ JSX transform):
```typescript
export function MapSkeleton() {
  return (
    <div className="h-full w-full bg-blue-900/50 flex items-center justify-center">
      <p className="text-white/60 text-sm">Karte wird geladen…</p>
    </div>
  );
}
```

Copy `flex items-center justify-center` centering idiom from `src/App.tsx` line 7.

---

### `src/components/restaurants/RestaurantList.tsx` (container component, request-response)

**Analog:** `src/context/AppContext.tsx` — provider/consumer structure; `src/data/restaurants.ts` — data import

**Imports pattern**:
```typescript
import { RESTAURANTS } from '@/data/restaurants';
import { RestaurantListItem } from './RestaurantListItem';
```

**glass-card usage pattern** (from `src/styles/glass.css` lines 5–10 — apply the existing class):
```tsx
export function RestaurantList() {
  return (
    <div className="glass-card h-full flex flex-col p-0 rounded-none lg:rounded-xl">
      {/* Panel header */}
      <div className="px-6 py-4 border-b border-white/20 flex-none">
        <h2 className="text-xl font-semibold leading-tight text-white">Restaurants</h2>
      </div>
      {/* Scrollable list body */}
      <ul className="overflow-y-auto flex-1 divide-y divide-white/10">
        {RESTAURANTS.map(r => (
          <RestaurantListItem key={r.id} restaurant={r} />
        ))}
      </ul>
    </div>
  );
}
```

**Typography pattern** — "Restaurants" heading uses Display scale (`text-xl font-semibold leading-tight`) per UI-SPEC Typography table.

---

### `src/components/restaurants/RestaurantListItem.tsx` (list item component, event-driven)

**Analog:** `src/context/AppContext.tsx` lines 29–31 (`selectRestaurant` dispatch) + `src/hooks/useLocalStorage.ts` lines 14–16 (callback pattern)

**Imports pattern**:
```typescript
import { useAppState } from '@/context/AppContext';
import type { Restaurant } from '@/types';
```

**Context dispatch pattern** — copy from `src/context/AppContext.tsx` lines 29–31:
```typescript
// AppContext.tsx lines 29–31 — the exact dispatch call to copy
const selectRestaurant = (id: string | null) => {
  dispatch({ type: 'SELECT', id });
};
// In RestaurantListItem, call via:
const { selectedId, selectRestaurant } = useAppState();
```

**Selected state + hover pattern** (UI-SPEC RestaurantListItem spec):
```tsx
interface RestaurantListItemProps {
  restaurant: Restaurant;
}

export function RestaurantListItem({ restaurant: r }: RestaurantListItemProps) {
  const { selectedId, selectRestaurant } = useAppState();
  const isSelected = selectedId === r.id;

  return (
    <li
      className={[
        'flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors min-h-[44px]',
        'hover:bg-white/10',
        isSelected
          ? 'border-l-[3px] border-[#38D9A9] bg-white/10 pl-[13px]'
          : 'border-l-[3px] border-transparent',
      ].join(' ')}
      onClick={() => selectRestaurant(r.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') selectRestaurant(r.id);
      }}
      tabIndex={0}
      role="button"
      aria-pressed={isSelected}
    >
      {/* Rating star */}
      <span className="flex-none text-sm">
        <span className="text-[#FFA94D]">★</span>
        <span className="text-white/80 text-sm"> {r.rating}</span>
      </span>
      {/* Name + city stack */}
      <span className="flex-1 min-w-0">
        <span className="block text-base font-semibold leading-tight text-white truncate">{r.name}</span>
        <span className="block text-xs font-normal leading-snug text-white/70">{r.city}</span>
      </span>
      {/* Taxiteller badge */}
      {r.hasTaxitellerMention && (
        <span className="ml-auto flex-none text-xs font-normal px-2 py-0.5 rounded-full bg-[#38D9A9]/20 text-[#38D9A9] border border-[#38D9A9]/40">
          Taxiteller
        </span>
      )}
    </li>
  );
}
```

---

### `src/styles/glass.css` (CSS config — extend, not replace)

**Analog:** `src/styles/glass.css` (current file — add popup rule below existing `.glass-nav`)

**Current file structure to preserve** (`src/styles/glass.css` lines 1–14):
```css
/* src/styles/glass.css */
.glass-card { @apply bg-white/15 backdrop-blur-md border border-white/20 rounded-xl shadow-lg; }
.glass-nav  { @apply bg-white/10 backdrop-blur-md border-b border-white/20 shadow-md; }
```

**New rule to append** — Leaflet popup glass override (from RESEARCH.md lines 431–444):
```css
/* Leaflet popup — glassmorphism override */
.leaflet-popup-content-wrapper {
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  color: white;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}
.leaflet-popup-tip {
  background: rgba(255, 255, 255, 0.2);
}
```

Note: Raw CSS (not `@apply`) is required here because `.leaflet-popup-content-wrapper` is injected by Leaflet outside React's component tree. Tailwind `@apply` cannot target third-party DOM nodes reliably.

---

## Shared Patterns

### Context Consumption
**Source:** `src/context/AppContext.tsx` lines 48–54
**Apply to:** `MapController.tsx`, `RestaurantListItem.tsx`
```typescript
// Standard consumer hook — throws if outside AppContextProvider
const { selectedId, selectRestaurant } = useAppState();
```

### `@/` Path Alias
**Source:** All existing files (e.g., `src/context/AppContext.tsx` line 3, `src/hooks/useRankings.ts` line 2)
**Apply to:** All new files
```typescript
// Always use @/ alias for src/ imports — never use relative ../../ paths
import { RESTAURANTS } from '@/data/restaurants';
import { useAppState } from '@/context/AppContext';
import type { Restaurant } from '@/types';
```

### TypeScript Named Exports
**Source:** `src/context/AppContext.tsx` lines 25, 48; `src/hooks/useRankings.ts` line 43; `src/hooks/useLocalStorage.ts` line 4
**Apply to:** All new component and hook files
```typescript
// Named exports — not default — for all non-lazy-loaded components
export function RestaurantList() { ... }
export function RestaurantListItem(...) { ... }
export function MapController(...) { ... }
export function MapSkeleton() { ... }
// Exception: MapView uses default export because React.lazy() requires it
export default function MapView() { ... }
```

### Tailwind Typography Scale
**Source:** `src/styles/glass.css` + UI-SPEC Typography table
**Apply to:** All components with text
```
text-xl font-semibold leading-tight   → Display  (sidebar heading "Restaurants")
text-base font-semibold leading-tight → Heading   (restaurant name)
text-sm font-normal leading-normal    → Body      (address, review, rating number)
text-xs font-normal leading-snug      → Label     (city, badge text)
```

### glassmorphism Color Tokens
**Source:** `src/styles/glass.css` line 5; `src/App.tsx` line 7
**Apply to:** `RestaurantList.tsx`, `RestaurantListItem.tsx`
```
.glass-card           → bg-white/15 backdrop-blur-md border border-white/20 rounded-xl shadow-lg
hover state           → bg-white/10
selected state border → border-[#38D9A9]  (accent, tier-E teal)
star rating           → text-[#FFA94D]    (tier-A amber, semantic decoration)
dividers              → divide-white/10 / border-white/20
```

### Inline Style for Leaflet Popup Content
**Source:** RESEARCH.md line 413 (UI-SPEC popup contract)
**Apply to:** `MapView.tsx` Popup content div
```tsx
// Leaflet popup content requires style={{ color: 'white' }} as inline style
// because Leaflet's own CSS overrides text color inside .leaflet-popup-content.
// Tailwind text-white classes are not specific enough to win the cascade.
<div style={{ color: 'white' }}>
  {/* all popup content inside here */}
</div>
```

---

## No Analog Found

All files have analogs or direct patterns. No files require falling back to RESEARCH.md-only patterns.

---

## Metadata

**Analog search scope:** `src/` (all existing TypeScript and CSS files)
**Files scanned:** 8 (App.tsx, AppContext.tsx, types/index.ts, data/restaurants.ts, hooks/useRankings.ts, hooks/useLocalStorage.ts, styles/glass.css, main.tsx)
**Pattern extraction date:** 2026-04-14
