# Phase 02: Map Feature — Research

**Researched:** 2026-04-14
**Domain:** react-leaflet v4, Leaflet 1.9, React lazy/Suspense, Tailwind CSS responsive layout
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| MAP-01 | Interactive Leaflet map with OpenStreetMap tiles | `MapContainer` + `TileLayer` from react-leaflet; OSM tile URL pattern confirmed |
| MAP-02 | All 12 restaurants as markers on the map | `Marker` component with `position={[lat, lon]}`; 12 entries in RESTAURANTS data |
| MAP-03 | RS1 route as Polyline (restaurants sorted West→East by longitude) | `Polyline` component; RESTAURANTS already sorted west-to-east in data file |
| MAP-04 | Marker popup with name, address, rating, review snippet, Taxiteller badge | `<Popup>` child of `<Marker>`; content specified in UI-SPEC popup contract |
| MAP-05 | Restaurant list (scrollable, right of map on desktop) | `RestaurantList` component; `.glass-card` panel; `overflow-y-auto` |
| MAP-06 | List click → map flies to restaurant and opens popup | `AppStateContext.selectRestaurant()` dispatches `SELECT`; `MapController` calls `map.flyTo()` + `map.once('moveend', ...)` |
| MAP-07 | `MapController` component for imperative `flyTo` via `useMap()` (no remount) | `useMap()` hook inside `MapContainer` child tree; renders null |
| MAP-08 | Responsive layout: 60%/40% desktop, 50vh/scroll mobile | Tailwind `flex-col lg:flex-row` + `h-[50vh] lg:h-full` + `w-full lg:w-[60%]` |
</phase_requirements>

---

## Summary

Phase 1 is fully verified and complete. All foundation artifacts exist and are wired correctly: `react-leaflet@4.2.1` and `leaflet@1.9.4` are already installed, the Leaflet icon fix is in `main.tsx`, the 12-restaurant data file is complete with coordinates, `AppStateContext` exposes `selectRestaurant()` and `selectedId`, and the glassmorphism CSS classes are in `glass.css`. Phase 2 builds directly on this foundation without any setup work.

The two plans (02-01 and 02-02) have a clean boundary: 02-01 establishes the map container, tile layer, markers, and polyline (visual layer); 02-02 adds popup content, the sidebar list, and the imperative `flyTo` coordination (interaction layer). The most technically nuanced requirement is MAP-07 — the `MapController` pattern requires `useMap()` to be called inside the `MapContainer` child tree, and popup auto-open after `flyTo` must use `map.once('moveend', ...)` with a `markerRef` map, not a `setTimeout`. The UI-SPEC documents this contract in full detail.

react-leaflet v4 is the correct version to stay on: v5 (latest on npm) requires React 19, but this project targets React 18. No version upgrade is needed or appropriate.

**Primary recommendation:** Follow the two-plan boundary exactly — deliver a working bare map first, then layer in interactions. The `MapController` is the most fragile piece; use `map.once('moveend', ...)` and a `Map<string, L.Marker>` ref to open popups after fly animations complete.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Map rendering (tiles, markers, polyline) | Browser / Client | — | Leaflet is a client-only library; react-leaflet accesses `window` at module eval time, which is why `React.lazy` wrapping is mandatory |
| Popup display | Browser / Client | — | Leaflet popup lifecycle is managed entirely client-side |
| Sidebar list rendering | Browser / Client | — | Static data, no server needed |
| `flyTo` coordination | Browser / Client | — | Imperative Leaflet map instance call via `useMap()` hook |
| `selectedId` state | Browser / Client (AppStateContext) | — | Already implemented in Phase 1; reducer pattern |
| Responsive layout | Browser / Client | — | Tailwind utility classes; CSS media queries via `lg:` breakpoint |
| Restaurant data | Static file (`src/data/restaurants.ts`) | — | Phase 1 completed; no network fetches needed |

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react-leaflet | 4.2.1 (installed) | React component wrappers for Leaflet | Already installed; v5 requires React 19 which this project does not use |
| leaflet | 1.9.4 (installed) | Underlying map engine | Peer dependency of react-leaflet; already installed |
| @types/leaflet | 1.9.21 (installed) | TypeScript types for Leaflet | Already installed; needed for `L.Marker` ref typing |

> No new packages need to be installed for Phase 2. All dependencies are present from Phase 1.
> [VERIFIED: package.json inspection + npm view react-leaflet version = 5.0.0 confirms v4 is pinned in project]

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| tailwindcss | 3.4.19 (installed) | Responsive layout utilities | All layout classes (`lg:flex-row`, `h-[50vh]`, `w-[60%]`) |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| react-leaflet v4 | react-leaflet v5 | v5 requires React 19 — not compatible with this project's React 18 |
| OSM tile layer | MapTiler/Stadia | Requires API key; OSM is free and sufficient — explicitly in REQUIREMENTS.md |
| `map.once('moveend', ...)` | `setTimeout` | `setTimeout` is fragile and duration-dependent; `moveend` fires exactly when animation completes |

**Installation:** No new packages required. All dependencies are already in `node_modules`.

---

## Architecture Patterns

### System Architecture Diagram

```
User click on RestaurantListItem
         │
         ▼
AppStateContext.selectRestaurant(id)
         │  (dispatches SELECT action)
         ▼
selectedId updated in AppStateContext
         │
         ├─────────────────────────────────┐
         ▼                                 ▼
RestaurantListItem                  MapController
(selected border + bg highlight)    (useMap() → map.flyTo([lat,lng], 14))
                                           │
                                    map.once('moveend', ...)
                                           │
                                           ▼
                                    markerRefs.get(id).openPopup()

User click on Leaflet Marker
         │
         ▼
Leaflet default popup open
(no AppStateContext dispatch in Phase 2)
```

Data flow at render time:
```
RESTAURANTS (static data)
         │
         ├──────────────────────────────┐
         ▼                              ▼
MapView (React.lazy + Suspense)    RestaurantList
  │                                  │
  ├── MapContainer                   └── RestaurantListItem × 12
  │     ├── TileLayer (OSM)               selectedId from useAppState()
  │     ├── Marker × 12
  │     │     └── Popup (content)
  │     ├── Polyline (RS1 route)
  │     └── MapController
  │           useMap() + useAppState()
  └── MapSkeleton (Suspense fallback)
```

### Recommended Project Structure

```
src/
├── components/
│   ├── map/
│   │   ├── MapView.tsx          # React.lazy target — MapContainer + TileLayer + Markers + Polyline + MapController
│   │   ├── MapController.tsx    # renders null; useMap() + flyTo + openPopup
│   │   └── MapSkeleton.tsx      # Suspense fallback div
│   └── restaurants/
│       ├── RestaurantList.tsx       # glass-card panel wrapper + header + ul
│       └── RestaurantListItem.tsx   # single li with select, hover, selected states
├── context/
│   └── AppContext.tsx           # (Phase 1, complete) — selectedId + selectRestaurant
├── data/
│   └── restaurants.ts          # (Phase 1, complete) — 12 entries sorted W→E
└── App.tsx                     # Wire MapView (lazy) + RestaurantList in responsive container
```

### Pattern 1: React.lazy + Suspense for MapView

**What:** Leaflet accesses `window` at module evaluation time. In Vite + React, even client-side apps can trigger module evaluation before the DOM is fully ready. `React.lazy` defers module load until first render, preventing crashes.

**When to use:** Any component that imports from `leaflet` or `react-leaflet` directly.

```typescript
// Source: https://react-leaflet.js.org/docs/start-installation (confirmed behavior)
// src/App.tsx
import React, { Suspense, lazy } from 'react';
import { useAppState } from '@/context/AppContext';

const MapView = lazy(() => import('@/components/map/MapView'));

function App() {
  return (
    <AppContextProvider>
      <div className="flex flex-col lg:flex-row h-screen w-full">
        <div className="h-[50vh] lg:h-full w-full lg:w-[60%] relative flex-none lg:flex-auto">
          <Suspense fallback={<MapSkeleton />}>
            <MapView />
          </Suspense>
        </div>
        <div className="flex-1 lg:w-[40%] overflow-y-auto">
          <RestaurantList />
        </div>
      </div>
    </AppContextProvider>
  );
}
```

### Pattern 2: MapController with useMap() + flyTo + moveend

**What:** A render-null component placed inside `MapContainer` that watches `selectedId` and imperatively controls map position.

**When to use:** Any time external state (outside the map) needs to drive map camera.

```typescript
// Source: https://react-leaflet.js.org/docs/api-map (useMap hook)
// src/components/map/MapController.tsx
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

### Pattern 3: Marker ref map for openPopup

**What:** Store a `Map<string, L.Marker>` ref in `MapView`, populate via `ref` callbacks on each `<Marker>`, pass to `MapController`.

**When to use:** When you need to call imperative Leaflet methods on a specific marker from outside the marker component.

```typescript
// Source: https://react-leaflet.js.org/docs/example-draggable-marker (ref pattern)
// Inside MapView.tsx
import { useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { RESTAURANTS } from '@/data/restaurants';
import { MapController } from './MapController';

export default function MapView() {
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());

  const sortedByLon = [...RESTAURANTS].sort(
    (a, b) => a.coordinates.lon - b.coordinates.lon
  );
  const polylinePositions: [number, number][] = sortedByLon.map(
    r => [r.coordinates.lat, r.coordinates.lon]
  );

  return (
    <MapContainer
      center={[51.54, 7.23]}
      zoom={10}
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
        >
          <Popup>{/* content per UI-SPEC */}</Popup>
        </Marker>
      ))}
      <Polyline positions={polylinePositions} />
      <MapController markerRefs={markerRefs} />
    </MapContainer>
  );
}
```

### Pattern 4: Responsive split layout

**What:** Single root container switches between column (mobile) and row (desktop) with `lg:` prefix.

```tsx
// Source: UI-SPEC.md Layout section (verified against Tailwind docs)
<div className="flex flex-col lg:flex-row h-screen w-full">
  {/* Map column */}
  <div className="h-[50vh] lg:h-full w-full lg:w-[60%] relative flex-none">
    {/* MapView */}
  </div>
  {/* Sidebar column */}
  <div className="flex-1 lg:w-[40%] h-full flex flex-col overflow-hidden">
    <RestaurantList />
  </div>
</div>
```

### Anti-Patterns to Avoid

- **Importing leaflet/react-leaflet outside a lazy boundary:** Causes `window is not defined` in SSR-like environments and Vite HMR edge cases. Always wrap in `React.lazy`.
- **Using `setTimeout` instead of `map.once('moveend')`:** `flyTo` animation duration varies with distance. `setTimeout` with a fixed delay will open the popup too early or too late.
- **Calling `useMap()` outside `MapContainer`:** The hook throws if not inside a `MapContainer` descendant. `MapController` MUST be a child of `MapContainer`, not a sibling.
- **Re-creating `MapContainer` on re-render:** `MapContainer` props are immutable — changing `center` or `zoom` after mount has no effect. Use `map.flyTo()` for programmatic movement.
- **Passing `[lat, lon]` as `coordinates.lon` first:** Leaflet uses `[lat, lng]` order (not `[lng, lat]`). The data file uses `{ lat, lon }` — always destructure in order `[r.coordinates.lat, r.coordinates.lon]`.
- **`selectedId` watch triggering on every render:** Use a `prevIdRef` to skip re-triggering `flyTo` when `selectedId` has not changed (e.g., on unrelated context updates).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Map rendering | Custom canvas/SVG map | Leaflet via react-leaflet | Tile caching, touch, zoom, accessibility all built-in |
| Popup positioning | Custom tooltip component | Leaflet `<Popup>` child | Leaflet handles anchor point, overflow, map edge detection |
| Fly animation | Custom `requestAnimationFrame` movement | `map.flyTo()` | Leaflet easing, cancellation, and `moveend` event are production-tested |
| OSM tile attribution | Remove or replace attribution | Keep Leaflet's default OSM attribution | OSM tile usage requires attribution per ODbL license |
| Leaflet icon paths | Custom icon loading | Phase 1 icon fix already in `main.tsx` | Vite-hashed URLs; already solved — do not redo |

**Key insight:** Leaflet's imperative API is designed for exactly this use case. The only challenge in Phase 2 is bridging React's declarative model (context state) with Leaflet's imperative model (`map.flyTo`, `marker.openPopup`). The `MapController` pattern is the canonical solution.

---

## Common Pitfalls

### Pitfall 1: MapContainer height not set
**What goes wrong:** Map renders as a 0px-height container — nothing visible.
**Why it happens:** Leaflet's `MapContainer` div inherits height from its parent, and `h-full` requires a parent with an explicit height.
**How to avoid:** The map column wrapper must have `h-[50vh] lg:h-full`; `MapContainer` gets `className="h-full w-full"`. The root container has `h-screen`.
**Warning signs:** Map area is invisible or 0px tall in browser dev tools.

### Pitfall 2: `useMap()` called outside MapContainer child tree
**What goes wrong:** React throws "No map instance found" or similar error at runtime.
**Why it happens:** `useMap()` reads from a React context provided by `MapContainer`. Any component calling it must be in the subtree rendered as children of `MapContainer`.
**How to avoid:** `MapController` is rendered as a direct child inside `<MapContainer>` in `MapView.tsx`, not in `App.tsx`.
**Warning signs:** TypeScript won't catch this — it's a runtime error.

### Pitfall 3: flyTo + openPopup race condition
**What goes wrong:** `marker.openPopup()` is called before `flyTo` animation completes. The popup opens at the old position, then snaps after the animation.
**Why it happens:** `map.flyTo()` is asynchronous; the animation runs over ~1 second.
**How to avoid:** Use `map.once('moveend', () => marker.openPopup())`. The `moveend` event fires exactly once when the animation completes.
**Warning signs:** Popup appears mid-animation, or appears at the wrong screen position.

### Pitfall 4: RS1 Polyline renders East→West
**What goes wrong:** The polyline appears correct visually, but draws in the wrong direction (not semantic requirement, but worth noting).
**Why it happens:** `RESTAURANTS` data is already sorted west-to-east — but a developer might accidentally sort descending.
**How to avoid:** Verify sort: `[...RESTAURANTS].sort((a, b) => a.coordinates.lon - b.coordinates.lon)`. Ascending lon = west to east.
**Warning signs:** `rhodos-moers` (lon 6.64) should be first; `elgreco-hamm` (lon 7.82) should be last.

### Pitfall 5: Leaflet CSS not loaded before react-leaflet components
**What goes wrong:** Markers appear as broken images; map tiles have no styling.
**Why it happens:** Leaflet's CSS sets up icon dimensions and tile layer z-indices. Without it, icons have no size.
**How to avoid:** `main.tsx` already imports `leaflet/dist/leaflet.css` before `./index.css`. Phase 2 MUST NOT move or reorder these imports.
**Warning signs:** Marker icons appear as broken-image boxes (20×20px placeholder).

### Pitfall 6: `MapContainer` `center` and `zoom` are immutable
**What goes wrong:** Developer passes `center` bound to state, expects the map to re-center when state changes.
**Why it happens:** `MapContainer` creates the Leaflet map instance once on mount with the initial `center`/`zoom`. Subsequent prop changes are ignored.
**How to avoid:** Use `map.flyTo()` or `map.setView()` via `useMap()` for all programmatic movement after mount. Initial values should be module-level constants.
**Warning signs:** Changing `center` prop has no visible effect.

### Pitfall 7: `ref` callback on `<Marker>` with TypeScript
**What goes wrong:** TypeScript error — `ref` prop type doesn't match `L.Marker`.
**Why it happens:** react-leaflet v4 `<Marker>` accepts `ref` but the type needs `React.RefCallback<L.Marker>`.
**How to avoid:** Use the callback ref pattern: `ref={(marker) => { if (marker) refs.set(id, marker); else refs.delete(id); }}`. The `useRef<Map<string, L.Marker>>(new Map())` gives the correct type.
**Warning signs:** TypeScript errors on the `ref` prop of `<Marker>`.

---

## Code Examples

Verified patterns from official sources:

### OSM TileLayer attribution string
```typescript
// Source: https://react-leaflet.js.org/docs/example-popup-marker
<TileLayer
  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
/>
```

### useMap flyTo pattern
```typescript
// Source: https://react-leaflet.js.org/docs/example-events (flyTo usage)
const map = useMap();
map.flyTo([lat, lng], 14);
```

### map.once for single-fire event
```typescript
// Source: https://github.com/leaflet/leaflet/blob/main/docs/reference.html
map.once('moveend', () => {
  marker.openPopup();
});
```

### Leaflet flyTo with options
```typescript
// Source: https://github.com/leaflet/leaflet/blob/main/docs/reference-2.0.0.html
map.flyTo([51.505, -0.09], 13, { animate: true, duration: 2.0 });
// Default: animate: true, no custom duration (let Leaflet decide based on distance)
```

### Popup content structure (from UI-SPEC)
```tsx
// UI-SPEC.md Popup Content Contract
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

### Popup CSS override (glass style)
```css
/* To be added to glass.css or index.css */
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

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `MapConsumer` component | `useMap()` hook | react-leaflet v4 (2022) | `MapConsumer` removed; hooks are the standard |
| `whenCreated` prop on MapContainer | `useMap()` in child component | react-leaflet v4 (2022) | `whenCreated` removed; use `useMap()` hook inside children |
| CommonJS/UMD react-leaflet | ESM only | react-leaflet v4 (2022) | Vite handles ESM natively — no impact here |
| react-leaflet v4 (React 18) | react-leaflet v5 (React 19) | 2024-2025 | v5 requires React 19; project stays on v4 |

**Deprecated/outdated:**
- `MapConsumer`: Removed in react-leaflet v4 — use `useMap()` hook instead
- `whenCreated` prop: Removed in react-leaflet v4 — use `useMap()` in a child component
- `onOpen`/`onClose` props on Popup: Removed in react-leaflet v4 — use `eventHandlers` prop

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | RESTAURANTS data is already sorted west-to-east (ascending lon) | Architecture Patterns, Pattern 3 | Polyline draws in wrong order; low risk — data file was confirmed sorted in Phase 1 verification |
| A2 | `map.once('moveend', ...)` fires reliably after flyTo on all browsers | Common Pitfalls #3 | Popup doesn't open after fly — fallback would be a short setTimeout, but this is considered poor practice |

**Both claims are LOW risk** — A1 is verified by FOUND-04 verification report; A2 is standard Leaflet behavior documented in the Leaflet changelog.

---

## Open Questions

1. **MapView file import structure for TypeScript**
   - What we know: react-leaflet v4 requires importing from the package entry-point (`import { X } from 'react-leaflet'`) for TypeScript types, not subpaths
   - What's unclear: None — this is clearly documented
   - Recommendation: Always use `import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'`

2. **Popup opens on marker click — does it also dispatch SELECT to context?**
   - What we know: UI-SPEC states "No deselect — `selectedId` persists until a new selection"; clicking a marker opens the popup via Leaflet default behavior
   - What's unclear: Whether clicking a marker should also update `selectedId` to highlight the list item
   - Recommendation: For Phase 2, clicking a marker should dispatch `SELECT` to sync the sidebar highlight. Use `eventHandlers={{ click: () => selectRestaurant(r.id) }}` on each `<Marker>`. The UI-SPEC interaction table confirms this direction (list highlight is driven by `SELECT` action).

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| react-leaflet | MAP-01 through MAP-07 | Yes | 4.2.1 (installed) | — |
| leaflet | react-leaflet peer | Yes | 1.9.4 (installed) | — |
| @types/leaflet | TypeScript typing | Yes | 1.9.21 (installed) | — |
| tailwindcss | MAP-08 responsive layout | Yes | 3.4.19 (installed) | — |
| Node.js / npm | Build | Yes | (confirmed via npm view) | — |

**No missing dependencies.** All Phase 2 work is purely code within the existing installed stack.

---

## Validation Architecture

> `nyquist_validation` is set to `false` in `.planning/config.json` — this section is SKIPPED.

---

## Security Domain

Phase 2 involves no authentication, no user input beyond click events, no data persistence changes, no API keys, and no network requests other than OSM tile fetches (which are read-only, public, and handled by the browser's standard HTTP stack). OSM tile URLs are hardcoded strings — no user-controlled input reaches network calls.

No ASVS categories apply to this phase beyond V5 Input Validation — and the only "input" is a click event that selects a restaurant ID from a closed static set (`RESTAURANTS` array). No injection surface exists.

---

## Sources

### Primary (HIGH confidence)
- `/websites/react-leaflet_js` (Context7) — MapContainer, useMap, Marker/Popup/Polyline patterns, ref usage, TypeScript import guidance
- `/leaflet/leaflet` (Context7) — flyTo, moveend event, once(), openPopup, marker ref
- `package.json` (codebase) — verified installed versions of react-leaflet, leaflet, @types/leaflet
- `src/` codebase inspection — verified Phase 1 completion: types, data, context, icon fix, glass.css

### Secondary (MEDIUM confidence)
- [react-leaflet v5 release notes](https://github.com/PaulLeCam/react-leaflet/releases/tag/v5.0.0) — confirmed React 19 requirement, justifies staying on v4

### Tertiary (LOW confidence)
- None — all critical claims verified via codebase inspection or Context7

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — verified via package.json and npm registry
- Architecture: HIGH — Context7 confirmed all patterns; codebase inspection confirmed Phase 1 artifacts
- Pitfalls: HIGH — verified against official react-leaflet and Leaflet documentation

**Research date:** 2026-04-14
**Valid until:** 2026-05-14 (react-leaflet v4 is stable; project stays pinned to this version)
