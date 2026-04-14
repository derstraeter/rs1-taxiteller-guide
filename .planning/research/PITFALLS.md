# Domain Pitfalls

**Domain:** React 18 SPA — Leaflet maps + dnd-kit drag & drop + Tailwind glassmorphism
**Project:** RS1 Taxiteller Guide
**Researched:** 2026-04-14
**Confidence:** HIGH for Leaflet/Vite and dnd-kit (well-documented, stable failure modes); MEDIUM for Safari glassmorphism edge cases (browser-version-dependent)

---

## Critical Pitfalls

Mistakes that cause broken builds, invisible bugs, or full rewrites.

---

### Pitfall 1: Leaflet Marker Icons Are Broken in Vite (Production + Dev)

**What goes wrong:** Default Leaflet markers show as broken image icons (404) in any Vite project. The map renders, but all markers appear as red question marks or nothing at all.

**Why it happens:** Leaflet's default `L.Icon.Default` resolves icon image URLs at runtime using `L.Icon.Default.prototype._getIconUrl`, which internally uses `require()` to resolve paths from `leaflet/dist/images/`. Vite does not process `require()` calls in the same way Webpack does — the asset fingerprinting breaks the relative path logic that Leaflet baked in for Webpack-era toolchains.

**Consequences:** All default markers are invisible. This happens silently — no thrown error, just a broken `<img>` tag in the DOM.

**Prevention — the canonical fix (HIGH confidence):**

```typescript
// src/utils/leaflet-icons.ts — import once, call once at app boot
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;

L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});
```

Import this file at the very top of `main.tsx` (before any component import that might trigger Leaflet). The Vite static asset imports produce correct hashed URLs; merging them into `L.Icon.Default` overrides the broken runtime resolver.

**Alternative:** Use custom `L.icon()` instances per marker type and never rely on `L.Icon.Default` at all. This is cleaner for a project that uses custom marker designs anyway (e.g., numbered markers for 12 restaurants).

**Detection:** Open DevTools → Network tab → filter for `.png`. If marker images return 404, this is the cause.

---

### Pitfall 2: Leaflet CSS Must Be Imported Before Component Mount

**What goes wrong:** Map tiles render but the zoom controls are mispositioned, the attribution box overlaps content, or the map container collapses to zero height.

**Why it happens:** `leaflet/dist/leaflet.css` sets the layout rules for `.leaflet-container`, `.leaflet-control`, and tile layer stacking contexts. If it is imported after component CSS (or not at all), Tailwind's reset can strip critical layout properties.

**Prevention (HIGH confidence):**

```typescript
// main.tsx — order matters
import 'leaflet/dist/leaflet.css';  // FIRST
import './index.css';               // Tailwind after
import App from './App';
```

The `MapContainer` also requires an explicit height on its DOM element. Tailwind utility `h-full` only works if every ancestor up to the root also has a height. The reliable pattern:

```tsx
// The container div needs an explicit height, not just h-full
<div className="h-[400px] w-full">   // or h-screen, or a calc() value
  <MapContainer ...>
```

**Detection:** Inspect `.leaflet-container` in DevTools — if it has `height: 0` the CSS import order or parent height is wrong.

---

### Pitfall 3: React-Leaflet Map Re-renders Destroy the Map Instance

**What goes wrong:** Any state update in a parent component that contains `<MapContainer>` causes the map to unmount and remount, resetting the viewport, firing `load` events again, and causing a visible flicker or blank map.

**Why it happens:** `MapContainer` creates a Leaflet map instance on mount and destroys it on unmount. If `MapContainer` receives new props that are object or array literals (e.g., `center={[51.5, 7.2]}` inline), React sees a new reference every render and may remount the component depending on the component tree structure. More dangerously, if the parent holding map state re-renders frequently (e.g., it also holds the tier-ranking state), the map will re-initialize on every drag event.

**Prevention (HIGH confidence):**

1. **Isolate the map in its own component.** Never co-locate tier-ranking state with the `MapContainer` parent. Use separate components for the map tab and the ranking tab so React cannot accidentally unmount the map during drag operations.

2. **Memoize the initial center/bounds:**
```typescript
const INITIAL_CENTER: LatLngExpression = [51.5, 7.2]; // module-level constant, not inline
const INITIAL_ZOOM = 10;
```

3. **Use `useMap()` for imperative operations**, not prop changes:
```typescript
// WRONG — causes re-render, possibly re-init
<MapContainer center={selectedRestaurantCoords}>

// RIGHT — use the hook inside a child component
function MapController({ center }: { center: LatLngExpression }) {
  const map = useMap();
  useEffect(() => { map.flyTo(center, 14); }, [center, map]);
  return null;
}
```

4. The `key` prop on `MapContainer` is a deliberate re-mount trigger. Never derive it from anything that changes during normal use.

**Detection:** React DevTools Profiler → if `MapContainer` shows a blue "remounted" flash during drag operations, state is leaking across components.

---

### Pitfall 4: dnd-kit — Missing DragOverlay Causes Janky Mobile Experience

**What goes wrong:** On mobile, dragged items flicker, show no visual drag ghost, or the original item disappears mid-drag with nothing replacing it visually. On desktop this is merely cosmetic; on mobile it makes the UI feel broken.

**Why it happens:** dnd-kit does not create a drag ghost automatically. Without `<DragOverlay>`, the dragged item either stays in place (when using `CSS.Transform`) or becomes invisible. The `DragOverlay` component renders into a portal and follows the pointer/touch position independently.

**Prevention (HIGH confidence):**

```tsx
import { DndContext, DragOverlay } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';

// In your TierMaker component:
const [activeId, setActiveId] = useState<string | null>(null);

<DndContext
  onDragStart={({ active }) => setActiveId(active.id as string)}
  onDragEnd={handleDragEnd}
>
  <SortableContext items={restaurantIds}>
    {/* tier rows and pool */}
  </SortableContext>

  <DragOverlay>
    {activeId ? <RestaurantCard id={activeId} isDragging /> : null}
  </DragOverlay>
</DndContext>
```

The `DragOverlay` child should be a visually identical copy of the draggable card. Pass `isDragging` to suppress hover effects on the overlay clone.

---

### Pitfall 5: dnd-kit — PointerSensor Blocks Mobile Scroll

**What goes wrong:** On mobile, the entire page becomes unscrollable once a `DndContext` with only `PointerSensor` is rendered. Users cannot scroll the tier list or the restaurant pool.

**Why it happens:** `PointerSensor` activates on `pointerdown` with zero delay by default. On touch devices, `pointerdown` fires immediately when a finger lands, which captures the touch event before the browser's scroll handler can claim it. The result: every touch is interpreted as a potential drag, killing scroll.

**Prevention (HIGH confidence):**

Use a distance-based activation constraint, and combine `PointerSensor` with `TouchSensor` using appropriate delays:

```typescript
import {
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';

const sensors = useSensors(
  useSensor(PointerSensor, {
    activationConstraint: {
      distance: 8, // px — must move 8px before drag activates
    },
  }),
  useSensor(TouchSensor, {
    activationConstraint: {
      delay: 250,      // ms — hold 250ms before drag activates
      tolerance: 5,    // px — finger can move 5px during delay without cancelling
    },
  }),
  useSensor(KeyboardSensor)
);

<DndContext sensors={sensors} ...>
```

The `delay: 250` gives the browser's native scroll handler time to claim a quick swipe, while a deliberate hold activates drag. The `tolerance: 5` prevents accidental cancellation from a slightly unsteady finger.

**Important tradeoff:** A 250ms delay makes drag feel slightly sluggish. 200ms is the practical minimum before users notice scroll being blocked again on fast swipes.

---

### Pitfall 6: dnd-kit SortableContext — id Type Mismatch Breaks Reordering

**What goes wrong:** Items drag but drop into wrong positions, or the order reverts immediately after drop. No error is thrown.

**Why it happens:** `SortableContext` requires the `items` array and the `id` on each `useSortable()` call to be the same type — either all `string` or all `number`. TypeScript won't catch a `number[]` items array paired with `string` ids from `useSortable`. The sort algorithm uses strict equality (`===`) for index lookup and silently fails to find the active item.

**Prevention (HIGH confidence):**

```typescript
// Define ids as strings everywhere — never numbers
const restaurantIds: UniqueIdentifier[] = restaurants.map(r => String(r.id));

// In useSortable
const { attributes, listeners, ... } = useSortable({ id: String(restaurant.id) });

// In SortableContext
<SortableContext items={restaurantIds} strategy={verticalListSortingStrategy}>
```

Use `String()` coercion at the data layer boundary (where you map your restaurant objects to ids), not scattered across components.

---

## Moderate Pitfalls

---

### Pitfall 7: Tailwind Glassmorphism — backdrop-filter Requires a Stacking Context

**What goes wrong:** `backdrop-blur-md` or `backdrop-filter` applied to a card has no visible effect — the card appears as a flat, fully opaque color.

**Why it happens:** `backdrop-filter` only blurs what is visually behind the element in the browser's compositing stack. Two failure modes:

1. **No background transparency:** If the element has `bg-white` (fully opaque) instead of `bg-white/20` (20% opacity), there is nothing to blur through. The filter applies but is invisible.
2. **Missing stacking context on parent:** In some browsers, if a parent has `overflow: hidden` combined with `border-radius`, the backdrop filter is clipped and appears to not work.

**Prevention (MEDIUM confidence):**

```css
/* Correct glassmorphism pattern */
.glass-card {
  background: rgba(255, 255, 255, 0.15);   /* bg-white/15 in Tailwind */
  backdrop-filter: blur(12px);              /* backdrop-blur-md */
  -webkit-backdrop-filter: blur(12px);      /* Required for Safari */
  border: 1px solid rgba(255, 255, 255, 0.2);
}
```

In Tailwind:
```html
<div class="bg-white/15 backdrop-blur-md border border-white/20 rounded-xl">
```

The `-webkit-backdrop-filter` prefix is required for Safari (all versions). Tailwind's `backdrop-blur-*` utilities generate both prefixed and unprefixed versions automatically since Tailwind v3 — but verify your `tailwind.config.ts` does not have `backdropFilter` disabled in `corePlugins`.

**Safari-specific:** On iOS Safari < 16, `backdrop-filter` on elements inside a `position: fixed` container can cause the blur to be applied to the fixed layer's background rather than the page content below. If the glassmorphism is in a fixed header or modal, test on actual iOS Safari. The workaround is `position: sticky` or avoiding `position: fixed` for blurred elements on mobile.

---

### Pitfall 8: LocalStorage — JSON.parse on Corrupt or Stale Data

**What goes wrong:** On first load after a schema change (e.g., adding a new restaurant or changing the data structure), `JSON.parse` succeeds but returns an object with unexpected shape. Components read `undefined` for new fields, causing silent rendering bugs — missing restaurant names, wrong tier assignments.

**Why it happens:** LocalStorage is a string store with no schema versioning. Data written by a previous version of the app persists indefinitely.

**Prevention (HIGH confidence):**

```typescript
const STORAGE_KEY = 'rs1-taxiteller-rankings';
const STORAGE_VERSION = 1; // increment when schema changes

interface StoredRankings {
  version: number;
  tiers: Record<string, string[]>; // tierId → restaurantId[]
}

function loadRankings(): StoredRankings | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRankings;
    // Version guard — if schema changed, discard stale data
    if (parsed.version !== STORAGE_VERSION) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    // Corrupt JSON — clear and start fresh
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}
```

Always wrap `JSON.parse` in try/catch. Always version your stored schema. For this project, a single `version` field is sufficient — no need for migration logic since the data is easily regenerated.

---

### Pitfall 9: LocalStorage — Stale State on Tab/Window Focus

**What goes wrong:** User has the app open in two tabs. Rankings changed in tab A are not reflected when the user switches to tab B.

**Why it happens:** LocalStorage changes in one tab do not automatically trigger React re-renders in another tab. The state in memory diverges from LocalStorage.

**Prevention (MEDIUM confidence — relevant only if multi-tab use is expected):**

```typescript
useEffect(() => {
  const handleStorageEvent = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue !== null) {
      const updated = JSON.parse(e.newValue);
      setTierRankings(updated.tiers);
    }
  };
  window.addEventListener('storage', e => handleStorageEvent(e));
  return () => window.removeEventListener('storage', handleStorageEvent);
}, []);
```

The `storage` event only fires in other tabs, not the originating tab — so this does not cause double-updates. For a personal hobby app with a single tab, this is low priority but costs nothing to add.

---

### Pitfall 10: React-Leaflet TileLayer — Missing key Prop on URL Change

**What goes wrong:** Switching between tile providers (e.g., OSM standard → OSM cycle map) at runtime does not update the displayed tiles, or causes tiles from both providers to render simultaneously as overlapping layers.

**Why it happens:** React reconciliation sees `<TileLayer>` as the same component and only diffs the `url` prop. Leaflet's internal tile layer does not respond to a URL prop change the way React expects — it keeps fetching from the old URL until the layer is destroyed and recreated.

**Prevention (HIGH confidence):**

```tsx
// Force remount when URL changes
<TileLayer
  key={tileLayerUrl}
  url={tileLayerUrl}
  attribution='&copy; <a href="https://osm.org">OpenStreetMap</a>'
/>
```

For this project (single tile provider — OSM), this pitfall is not triggered. Note it for any future tile-provider toggle feature.

---

### Pitfall 11: dnd-kit — Multiple SortableContexts Require Separate DndContext or Careful id Namespacing

**What goes wrong:** Items dragged between the tier rows (S, A, B, C, D, F) and the unranked pool either drop into wrong containers or cause a console error about duplicate ids.

**Why it happens:** TierMaker-style layouts have multiple drop containers (one per tier + one pool). Each `SortableContext` must have globally unique item ids across all contexts within the same `DndContext`. If the same restaurant id appears in both a tier row and the pool simultaneously (which should not happen, but can occur during a bug), the sort algorithm breaks silently.

**Prevention (HIGH confidence):**

The `DndContext` should wrap the entire ranking UI (all tier rows + pool). Each tier row gets its own `SortableContext`. The `onDragEnd` handler is responsible for moving items between containers:

```typescript
function handleDragEnd(event: DragEndEvent) {
  const { active, over } = event;
  if (!over) return;

  const activeContainer = findContainerForId(active.id);   // which tier or pool
  const overContainer = findContainerForId(over.id);       // which tier or pool

  if (activeContainer === overContainer) {
    // Reorder within same container
    setTiers(prev => ({
      ...prev,
      [activeContainer]: arrayMove(prev[activeContainer], oldIndex, newIndex),
    }));
  } else {
    // Move between containers
    setTiers(prev => ({
      ...prev,
      [activeContainer]: prev[activeContainer].filter(id => id !== active.id),
      [overContainer]: [...prev[overContainer], active.id as string],
    }));
  }
}
```

Invariant to enforce: a restaurant id must appear in exactly one container at all times. Assert this in dev:

```typescript
if (process.env.NODE_ENV === 'development') {
  const allIds = Object.values(tiers).flat();
  const uniqueIds = new Set(allIds);
  console.assert(allIds.length === uniqueIds.size, 'Duplicate restaurant id in tier state');
}
```

---

## Minor Pitfalls

---

### Pitfall 12: Vite + Leaflet — Dynamic Import for SSR Safety

**What goes wrong:** In a Vite project that uses SSR (e.g., Vite SSR or a meta-framework like Astro), importing `react-leaflet` at the top level causes "window is not defined" because Leaflet accesses `window` immediately on import.

**Why it matters here:** This project is a pure client-side SPA deployed statically — there is no SSR. This pitfall does not apply in its traditional form. However, Vite's dependency pre-bundling can occasionally trigger the `window` access during the build scan phase if Leaflet is not properly externalized.

**Prevention (LOW risk for this project):**

If Vite throws during `vite build` with a reference to `window`, add to `vite.config.ts`:

```typescript
export default defineConfig({
  optimizeDeps: {
    exclude: ['leaflet'],
  },
});
```

Or, more conservatively, lazy-load the map component entirely:

```typescript
const MapView = lazy(() => import('./components/MapView'));
// Wrap with <Suspense fallback={<MapSkeleton />}>
```

Lazy loading the map is good practice regardless — it splits the Leaflet bundle (~150KB gzipped) into a separate chunk that only loads when the Map tab is active.

---

### Pitfall 13: Leaflet Polyline Coordinates — Lat/Lng Order vs Lng/Lat

**What goes wrong:** The RS1 route polyline renders in the Atlantic Ocean or as a diagonal line across the wrong continent.

**Why it happens:** Leaflet uses `[lat, lng]` order (latitude first). GeoJSON and many external data sources use `[lng, lat]` (longitude first). If you copy coordinates from a GeoJSON source without swapping, the polyline renders mirrored and in the wrong location.

**Prevention (HIGH confidence):**

```typescript
// Leaflet expects [latitude, longitude]
// RS1 runs roughly from Duisburg to Hamm — lat ~51.4–51.7, lng ~6.7–7.9
const rs1Route: LatLngExpression[] = [
  [51.43, 6.76],  // Duisburg (west end) — lat first, lng second
  [51.48, 7.20],  // Bochum area
  [51.68, 7.82],  // Hamm (east end)
  // ...
];
```

If importing from GeoJSON: `coordinates.map(([lng, lat]) => [lat, lng])` — swap explicitly.

---

### Pitfall 14: Tailwind Purge — Dynamic Class Names Are Stripped

**What goes wrong:** Tier row colors (S = gold, A = orange, etc.) applied via template literals are missing in production — the classes exist in development but disappear after `vite build`.

**Why it happens:** Tailwind's content scanning works on static strings. Dynamic class construction like `` `bg-${tier.color}-500` `` is not scanned and the class is purged from the production bundle.

**Prevention (HIGH confidence):**

```typescript
// WRONG — dynamic classes are purged
const tierClasses = { S: 'gold', A: 'orange', B: 'yellow' };
<div className={`bg-${tierClasses[tier]}-500`}>

// RIGHT — complete class names in a lookup object
const TIER_STYLES: Record<string, string> = {
  S: 'bg-yellow-400 text-yellow-900',
  A: 'bg-orange-400 text-orange-900',
  B: 'bg-green-400 text-green-900',
  C: 'bg-blue-400 text-blue-900',
  D: 'bg-purple-400 text-purple-900',
  F: 'bg-red-400 text-red-900',
};
<div className={TIER_STYLES[tier]}>
```

All complete class name strings must appear verbatim somewhere in source — either in a lookup table, an array, or the JSX directly.

---

### Pitfall 15: Map Resize After Tab Switch

**What goes wrong:** The map renders correctly when the app loads on the Map tab. But if the user starts on the Ranking tab (or switches to Ranking then back to Map), the map container is collapsed or the tiles only fill part of the visible area.

**Why it happens:** Leaflet calculates tile coverage based on the container's computed dimensions at mount time. If the container had zero width/height (because it was hidden via `display: none` or `visibility: hidden`), Leaflet records zero dimensions. Switching back to the visible tab does not automatically trigger a Leaflet resize.

**Prevention (HIGH confidence):**

Option A — Do not unmount the Map tab, just hide it:
```tsx
<div className={activeTab === 'map' ? 'block' : 'hidden'}>
  <MapContainer ...>
```
With `hidden` (which applies `display: none`), Leaflet still misses the resize on reveal.

Option B — Use `visibility: hidden` + `position: absolute` to preserve layout:
```tsx
<div style={{ visibility: activeTab === 'map' ? 'visible' : 'hidden', position: activeTab === 'map' ? 'static' : 'absolute' }}>
```

Option C — Invalidate map size on tab activation (recommended):
```typescript
function MapView({ isActive }: { isActive: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (isActive) {
      // Small delay lets the DOM fully repaint before measuring
      setTimeout(() => map.invalidateSize(), 50);
    }
  }, [isActive, map]);
  return null;
}
```

The `setTimeout` of 50ms is not a magic number — it just needs to run after the browser has committed the layout update that makes the container visible. `requestAnimationFrame` is a cleaner alternative:

```typescript
useEffect(() => {
  if (isActive) {
    const id = requestAnimationFrame(() => map.invalidateSize());
    return () => cancelAnimationFrame(id);
  }
}, [isActive, map]);
```

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|----------------|------------|
| Initial Leaflet setup | Broken marker icons (Pitfall 1) + CSS import order (Pitfall 2) | Fix both before any feature work |
| Map tab + Ranking tab separation | Map re-render on ranking state change (Pitfall 3) | Isolate components before wiring state |
| Tier drag & drop | PointerSensor blocks scroll (Pitfall 5) + DragOverlay missing (Pitfall 4) | Configure sensors + overlay from day one |
| Multi-container drag | SortableContext id namespacing (Pitfall 11) | Enforce single-container invariant with dev assertion |
| Glassmorphism UI | Safari `-webkit-backdrop-filter` (Pitfall 7) | Include prefix in every blur rule |
| LocalStorage persistence | Schema versioning (Pitfall 8) | Add version field before first write |
| Production build | Tailwind class purge for tier colors (Pitfall 14) | Use complete class name lookup table |
| Map tab activation | Map resize after tab switch (Pitfall 15) | Use `invalidateSize()` + `requestAnimationFrame` |

---

## Sources

**Confidence note:** WebSearch and WebFetch were unavailable during this research session. All findings are drawn from training knowledge of well-documented, stable failure modes in these libraries. The Leaflet/Vite icon issue (Pitfall 1), dnd-kit sensor configuration (Pitfalls 4–6), Tailwind purge behavior (Pitfall 14), and Leaflet `invalidateSize` (Pitfall 15) are among the most frequently reported issues in their respective communities and are extremely well-established. Confidence is HIGH for these. The Safari `backdrop-filter` behavior (Pitfall 7) is MEDIUM — browser behavior on specific iOS Safari versions may have changed since training data cutoff.

- Leaflet icon fix: well-documented pattern in react-leaflet GitHub issues and community guides since 2020, stable across Vite versions
- dnd-kit sensors: documented in `@dnd-kit/core` README and API docs (docs.dndkit.com)
- Tailwind content scanning: documented in Tailwind CSS v3 "Content Configuration" guide
- Leaflet `invalidateSize`: documented in Leaflet API reference under `Map` methods
