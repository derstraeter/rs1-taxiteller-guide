# Phase 4: App Shell & Polish - Research

**Researched:** 2026-04-17
**Domain:** React SPA shell architecture, tab navigation, Leaflet invalidateSize, glassmorphism Tailwind, Vite production build, Vercel/Netlify SPA routing
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| UX-01 | Horizontale Tab-Navigation (Karte / Ranking), fixed am oberen Bildschirmrand | AppShell + TabNav components; `.glass-nav` CSS class already exists |
| UX-02 | Glassmorphism-Design: `backdrop-blur-md`, `bg-white/15`, `border-white/20`, abgerundete Ecken | `glass.css` already defines `.glass-card` and `.glass-nav`; no new CSS needed |
| UX-03 | Tier-Farben korrekt dargestellt: S=coral through F=cyan | `TIER_STYLES` in `src/constants/tierStyles.ts` already implemented and Tailwind-safelisted |
| UX-04 | `invalidateSize()` + `requestAnimationFrame` beim Wechsel zum Karten-Tab | Leaflet map instance accessible via `useMap()` or ref; must fire after CSS `display` flip |
| UX-05 | Mobile-first Responsive Design (Breakpoints: 640px, 768px, 1024px) | Existing Phase 2 layout handles these; Phase 4 re-wires without changing breakpoints |
| UX-06 | Touch-optimiertes Drag & Drop (keine Scroll-Konflikte, 250ms Delay) | Already implemented via `TouchSensor` in `RankingView.tsx`; no new work |
| UX-07 | Taxiteller-Badge auf Restaurant-Karten (wenn `hasTaxitellerMention: true`) | Badge already exists in `RestaurantCard.tsx` (line 45-49); audit confirms it is present |
| UX-08 | Vercel/Netlify-kompatible statische Build-Ausgabe (`vite build`) | `vercel.json` + `netlify.toml` rewrite rules needed; `vite build` produces `dist/` already |
</phase_requirements>

---

## Summary

Phase 4 is a wiring-and-polish phase on top of three fully-implemented feature phases. The codebase audit reveals that most of the "hard" work is already done: `RestaurantCard` already renders the Taxiteller badge (UX-07 is effectively done), `glass.css` already defines `.glass-nav` (the TabNav class), `TIER_STYLES` is already implemented and safelisted in Tailwind (UX-03 done), and the TouchSensor configuration preventing scroll conflicts is already in `RankingView.tsx` (UX-06 done). The primary development work is: (1) building `AppShell` + `TabNav` as new components, (2) implementing `invalidateSize` correctly when switching back to the Karte tab, and (3) adding deployment config files plus verifying the production build.

The biggest technical risk is the `invalidateSize` pattern. The UI-SPEC locks the strategy to CSS `display` toggling (hidden/block) rather than unmount/remount, which is correct for preserving the Leaflet map instance. However, passing the map reference from the Leaflet context (inside `MapContainer`) up to `AppShell` (which sits outside it) requires a specific pattern: an `isVisible` prop passed into `MapView` that triggers a `useEffect`, or a forwarded ref using `useMap()`. Both approaches are documented below with the correct implementation.

The production build risk is low given that Vite 5 is already configured, path aliases are set, and the Leaflet icon fix is already applied in `main.tsx`. The only new file configuration needed is `vercel.json` / `netlify.toml` for SPA routing (to prevent 404 on direct URL access).

**Primary recommendation:** Build `AppShell` and `TabNav` first (plan 04-01), then do glassmorphism audit + badge audit + deployment config (plan 04-02). The phase should complete quickly because most features are already implemented — the risk is in getting the `invalidateSize` timing exactly right.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Tab state management | Frontend (React component state) | — | `activeTab` is pure UI state, no persistence needed, owned by `AppShell` via `useState` |
| TabNav rendering | Frontend (React) | — | Presentational component receiving props; no side effects |
| MapView visibility toggle | Frontend (CSS) | — | CSS `display` hidden/block is the correct approach; preserves Leaflet instance |
| Leaflet invalidateSize | Frontend (Leaflet API via useEffect) | — | Must run inside a `useEffect` that reacts to the `isVisible` prop change, after the DOM repaints |
| Glassmorphism styles | CSS layer (`glass.css`) | Tailwind utilities | Custom classes already exist; phase 4 only audits and applies consistently |
| Tier color enforcement | Static constant + Tailwind safelist | — | `TIER_STYLES` already implemented; Tailwind safelist via complete class strings |
| Taxiteller badge | `RestaurantCard` component | — | Already present; audit confirms it renders on `hasTaxitellerMention: true` |
| SPA routing config | Deployment config files | — | `vercel.json` / `netlify.toml` rewrites; not React code |
| Production build | Vite build toolchain | TypeScript compiler | `tsc && vite build` already configured in `package.json` |

---

## Standard Stack

### Core (already installed — no new npm installs needed)

| Library | Version (installed) | Purpose | Status |
|---------|--------------------|---------|----|
| react | ^18.3.1 | Component model, `useState`, `useEffect`, `lazy`, `Suspense` | [VERIFIED: package.json] |
| react-dom | ^18.3.1 | Rendering | [VERIFIED: package.json] |
| leaflet | ^1.9.4 | Map engine; provides `invalidateSize()` on map instances | [VERIFIED: package.json] |
| react-leaflet | ^4.2.1 | React bindings; `useMap()` hook for imperative map access | [VERIFIED: package.json] |
| tailwindcss | ^3.4.19 | Utility classes; `backdrop-blur-md`, `bg-white/15` etc. | [VERIFIED: package.json] |
| vite | ^5.4.21 (dev) | Build tool; `dist/` output for static hosting | [VERIFIED: package.json] |
| typescript | ^5.9.3 (dev) | Type checking; `tsc && vite build` script | [VERIFIED: package.json] |

**Latest npm registry versions (for reference):**
- react-leaflet: 5.0.0 [VERIFIED: npm registry] — project pins ^4.2.1, no upgrade needed
- leaflet: 1.9.4 [VERIFIED: npm registry] — matches project
- vite: 8.0.8 [VERIFIED: npm registry] — project pins ^5.4.21, no upgrade needed for this phase

**No new npm installs required for Phase 4.**

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| CSS display toggle | Unmount/remount MapView | Unmount destroys Leaflet instance, causes grey tiles on remount; display toggle is correct |
| `isVisible` prop + useEffect | Context or event bus | Prop is simpler and keeps data flow explicit; no global state needed |
| Hand-rolled tab underline | Tailwind `border-b-2` | Tailwind is already in the project; no custom CSS needed beyond what exists |

---

## Architecture Patterns

### System Architecture Diagram

```
User clicks tab
       |
       v
   AppShell (useState: activeTab = 'karte' | 'ranking')
       |
       +---> TabNav (props: activeTab, onTabChange)
       |       |
       |       +---> [Karte] button  --> onClick: setActiveTab('karte')
       |       +---> [Ranking] button --> onClick: setActiveTab('ranking')
       |
       +---> Content area (pt-12 to clear fixed TabNav)
               |
               +---> MapView wrapper (display: block | hidden)
               |       |
               |       +---> <Suspense fallback={<MapSkeleton />}>
               |               |
               |               +---> MapView (React.lazy)
               |                       |
               |                       +---> MapContainer (Leaflet)
               |                       |       +-- TileLayer
               |                       |       +-- Markers (12x)
               |                       |       +-- MapController (flyTo + invalidateSize)
               |                       +---> RestaurantList
               |
               +---> RankingView wrapper (display: block | hidden)
                       |
                       +---> RankingView (DndContext, TierRows, UnrankedPool)
```

Key: `invalidateSize` fires inside `MapController` or a `useEffect` in `MapView` when `isVisible` prop transitions from false → true. The map instance is preserved across tab switches because the wrapper uses CSS display, not unmount.

### Recommended Project Structure

```
src/
├── AppShell.tsx              # new — owns activeTab state, renders TabNav + views
├── components/
│   ├── shell/
│   │   ├── AppShell.tsx      # alternative location (either src/ or shell/ subdirectory)
│   │   └── TabNav.tsx        # new — fixed nav bar with tab buttons
│   ├── map/
│   │   ├── MapView.tsx       # modify — accept isVisible prop; fire invalidateSize
│   │   ├── MapController.tsx # modify — add invalidateSize call OR leave in MapView
│   │   └── MapSkeleton.tsx   # no change
│   ├── ranking/
│   │   └── ...               # no changes in Phase 4
│   └── restaurants/
│       └── ...               # no changes in Phase 4
├── App.tsx                   # modify — replace RankingView with AppShell
└── styles/
    └── glass.css             # no changes needed
vercel.json                   # new — SPA rewrite rule
netlify.toml                  # new — SPA rewrite rule
```

**Location decision for AppShell:** The UI-SPEC lists `src/AppShell.tsx` OR `src/components/shell/AppShell.tsx`. Given the project's existing structure (components grouped in `src/components/`), `src/components/shell/` is cleaner. `src/App.tsx` then imports from there. The layout directory exists (`src/components/layout/.gitkeep`) but is empty — using `shell/` is more semantically accurate.

### Pattern 1: AppShell with CSS display toggle

```tsx
// src/components/shell/AppShell.tsx
// Source: UI-SPEC layout section (04-UI-SPEC.md lines 140-165)
import { lazy, Suspense, useState } from 'react';
import { TabNav } from './TabNav';
import { MapSkeleton } from '@/components/map/MapSkeleton';
import { RankingView } from '@/components/ranking/RankingView';
import { RestaurantList } from '@/components/restaurants/RestaurantList';

const MapView = lazy(() => import('@/components/map/MapView'));

type Tab = 'karte' | 'ranking';

export function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>('karte');

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
      <TabNav activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="pt-12">
        <div className={activeTab === 'karte' ? 'block h-[calc(100vh-3rem)]' : 'hidden'}>
          <Suspense fallback={<MapSkeleton />}>
            <MapView isVisible={activeTab === 'karte'} />
          </Suspense>
        </div>
        <div className={activeTab === 'ranking' ? 'block' : 'hidden'}>
          <RankingView />
        </div>
      </div>
    </div>
  );
}
```

### Pattern 2: TabNav component

```tsx
// src/components/shell/TabNav.tsx
// Source: UI-SPEC Component Inventory (04-UI-SPEC.md lines 196-216)
type Tab = 'karte' | 'ranking';

interface TabNavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export function TabNav({ activeTab, onTabChange }: TabNavProps) {
  return (
    <nav
      role="navigation"
      aria-label="Hauptnavigation"
      className="fixed top-0 left-0 right-0 z-50 glass-nav flex items-center gap-1 px-4 h-12"
    >
      <div role="tablist" className="flex items-center gap-1">
        {(['karte', 'ranking'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => onTabChange(tab)}
            className={[
              'px-4 py-2 text-base font-semibold rounded-t-lg transition-colors duration-150',
              activeTab === tab
                ? 'text-white border-b-2 border-[#38D9A9]'
                : 'text-white/50 hover:text-white/80',
            ].join(' ')}
          >
            {tab === 'karte' ? 'Karte' : 'Ranking'}
          </button>
        ))}
      </div>
    </nav>
  );
}
```

### Pattern 3: invalidateSize via isVisible prop

The critical pattern for UX-04. The Leaflet map instance is accessible via `useMap()` only inside a child of `<MapContainer>`. The `MapController` component already uses `useMap()`, making it the right place to handle `invalidateSize`.

**Option A — isVisible prop on MapView, forwarded to MapController (recommended):**

```tsx
// src/components/map/MapView.tsx — add isVisible prop
interface MapViewProps {
  isVisible?: boolean;
}

export default function MapView({ isVisible }: MapViewProps) {
  // ... existing code ...
  return (
    <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} className="h-full w-full">
      {/* ... existing children ... */}
      <MapController markerRefs={markerRefs} isVisible={isVisible} />
    </MapContainer>
  );
}

// src/components/map/MapController.tsx — add isVisible handling
interface MapControllerProps {
  markerRefs: React.MutableRefObject<Map<string, L.Marker>>;
  isVisible?: boolean;
}

export function MapController({ markerRefs, isVisible }: MapControllerProps) {
  const map = useMap();
  // ... existing selectedId effect ...

  // UX-04: invalidateSize when map becomes visible after tab switch
  useEffect(() => {
    if (!isVisible) return;
    requestAnimationFrame(() => {
      map.invalidateSize();
    });
  }, [isVisible, map]);

  return null;
}
```

**Why `requestAnimationFrame`:** The CSS `display: block` flip happens synchronously, but the browser hasn't performed layout yet at that moment. `requestAnimationFrame` defers `invalidateSize` until after the next paint, when Leaflet can measure the container's actual pixel dimensions. Without this, `invalidateSize` reads a zero-size container and does nothing.

**Option B — useEffect in MapView with a mapRef (alternative):**

```tsx
// Only viable if map instance is stored in a ref outside MapContainer
// Harder to implement correctly with react-leaflet v4; Option A is cleaner
```

**Option A is the recommended approach.** [ASSUMED — both patterns are established in the react-leaflet ecosystem, but Option A's exact API is based on training knowledge. The `useMap()` hook inside `MapController` is already verified in the codebase.]

### Pattern 4: App.tsx rewire

```tsx
// src/App.tsx — Phase 4 final wiring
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

### Pattern 5: Deployment config files

```json
// vercel.json — SPA rewrite rule
// Source: Vercel documentation (standard SPA pattern) [ASSUMED: training knowledge]
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

```toml
# netlify.toml — SPA rewrite rule
# Source: Netlify documentation (standard SPA pattern) [ASSUMED: training knowledge]
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

Both files live at the project root (same level as `package.json`). [VERIFIED: standard file locations for both platforms — confirmed by project structure]

### Anti-Patterns to Avoid

- **Unmounting MapView on tab switch:** Destroys the Leaflet map instance. The browser must reinitialize the entire map on re-mount, causing the grey-tile problem. Always use CSS `display` toggling.
- **Calling `invalidateSize()` synchronously (without rAF):** The container may not have its final dimensions yet. The `requestAnimationFrame` callback is mandatory.
- **Moving `invalidateSize` into AppShell via imperative ref:** React-leaflet's map instance lives inside `MapContainer`'s context. Reaching it from outside `MapContainer` requires complex ref forwarding. `MapController` is already inside the context — use it.
- **Wrapping both views in a single `<Suspense>`:** The `Suspense` boundary must wrap only `MapView` (the lazy component), not `RankingView`. Putting both inside one boundary causes `RankingView` to show a skeleton during map loading.
- **Constructing Tailwind class names dynamically:** `bg-[${color}]` will be purged in production because Tailwind's scanner won't find complete class strings. `TIER_STYLES` already uses complete string literals — do not refactor this.
- **Using `clsx` or `cn()`:** Not installed. The project uses the array-join pattern: `['base classes', conditional ? 'a' : 'b'].join(' ')`. [VERIFIED: package.json, 03-PATTERNS.md]

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Map resize after display change | Custom ResizeObserver polling | `map.invalidateSize()` via `useMap()` + rAF | Leaflet's built-in API handles all tile recalculation; custom polling has race conditions |
| Glassmorphism card styles | Inline styles per component | `.glass-card` / `.glass-nav` from `glass.css` | Already defined, already used across components, consistent rendering |
| Tier color lookup at runtime | `switch` / template literals | `TIER_STYLES` constant | Tailwind's scanner needs complete class strings at build time |
| SPA routing on static hosts | Express server / edge function | `vercel.json` + `netlify.toml` redirects | Platform-native solution; zero runtime cost |
| Tab underline animation | CSS keyframes / JS animation | Tailwind `transition-colors duration-150` | Already used in the project; consistent with other interactive elements |

---

## Common Pitfalls

### Pitfall 1: Grey tiles after tab switch (the core risk)

**What goes wrong:** Map renders a grey rectangle when switching back to the Karte tab.
**Why it happens:** Leaflet calculates tile coverage based on the container's pixel dimensions. If `invalidateSize` fires before the browser repaints (or doesn't fire at all), Leaflet has cached the wrong size (often 0x0 from when the element was `display: hidden`).
**How to avoid:** Fire `map.invalidateSize()` inside a `requestAnimationFrame` callback, triggered by the `isVisible` prop transitioning from `false` to `true` in a `useEffect`.
**Warning signs:** Any grey area in the map viewport after tab switching during manual testing.

### Pitfall 2: RankingView loses DnD state on tab switch

**What goes wrong:** Dragged items reset to their original positions when switching tabs and back.
**Why it happens:** If `RankingView` were unmounted, its local `activeId` state would reset. However, since we use CSS display toggling (not unmount), `RankingView` stays mounted. This pitfall only applies if someone mistakenly uses conditional rendering (`activeTab === 'ranking' && <RankingView />`) instead of the display toggle.
**How to avoid:** Always use `className={activeTab === 'ranking' ? 'block' : 'hidden'}` on the wrapper div, not `{activeTab === 'ranking' && <RankingView />}`.
**Warning signs:** Active drag state disappears when switching away from and back to Ranking tab.

### Pitfall 3: Fixed TabNav overlapping content

**What goes wrong:** Page content scrolls behind the fixed TabNav instead of starting below it.
**Why it happens:** `position: fixed` removes the element from document flow. Without a top padding equal to the nav height, content starts at `top: 0`.
**How to avoid:** The content wrapper div must have `pt-12` (48px = `h-12` nav height). Already specified in UI-SPEC.
**Warning signs:** Content partially hidden behind the nav bar.

### Pitfall 4: Tailwind class purging in production

**What goes wrong:** Tier colors (coral, orange, etc.) disappear in `npm run build` output.
**Why it happens:** Tailwind's content scanner only keeps classes it finds as complete string literals in scanned files. Dynamically constructed classes (`bg-[${color}]`) are not found.
**How to avoid:** `TIER_STYLES` already uses complete string literals like `'bg-[#FF6B6B]'`. Do not refactor. Verify `tailwind.config.ts` content array includes `'./src/**/*.{ts,tsx}'`. [VERIFIED: tailwind.config.ts]
**Warning signs:** Colors appear in dev server but not in production preview.

### Pitfall 5: React.lazy import syntax

**What goes wrong:** `React.lazy` fails with a runtime error if the imported module doesn't have a default export.
**Why it happens:** `lazy(() => import('./MapView'))` requires the module to export a default. `MapView.tsx` currently uses `export default function MapView()` — this is correct.
**How to avoid:** Confirm `MapView.tsx` uses `export default`. [VERIFIED: MapView.tsx line 13]
**Warning signs:** `TypeError: The default export of a module used with React.lazy must be a React component` in the browser console.

### Pitfall 6: TabNav z-index conflict with Leaflet

**What goes wrong:** Leaflet's controls (zoom, attribution) or popups render above the TabNav.
**Why it happens:** Leaflet sets its pane z-indexes in the 400–1000 range. The TabNav must use a z-index higher than Leaflet's top pane.
**How to avoid:** TabNav uses `z-50` (Tailwind = z-index 50, i.e., 50). Leaflet's attribution/popups max out around z-index 1000 in some configurations. Consider using `z-[1001]` if overlap occurs. [ASSUMED — verify by running dev server and inspecting z-indexes]
**Warning signs:** Popup or zoom controls visually overlap the tab bar.

### Pitfall 7: `npm run build` fails due to TypeScript strict errors

**What goes wrong:** `tsc` step in `npm run build` (which runs `tsc && vite build`) fails on type errors that don't show in dev.
**Why it happens:** The dev server uses `@vitejs/plugin-react` which doesn't type-check. TypeScript errors only surface on `tsc`.
**How to avoid:** Run `npm run lint` (which runs `tsc --noEmit`) before committing changes in plan 04-02 to catch type errors early.
**Warning signs:** Build works in dev but fails in CI or production pipeline.

---

## Code Examples

### Verified: RestaurantCard Taxiteller badge (already implemented)

```tsx
// src/components/ranking/RestaurantCard.tsx lines 45-49 [VERIFIED: codebase]
{restaurant.hasTaxitellerMention && (
  <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-[#38D9A9]/20 text-[#38D9A9] border border-[#38D9A9]/40">
    Taxiteller
  </span>
)}
```

UX-07 is already implemented. Plan 04-02 should verify it renders correctly in the production build rather than rebuild it.

### Verified: .glass-nav class (already defined)

```css
/* src/styles/glass.css lines 12-15 [VERIFIED: codebase] */
.glass-nav {
  @apply bg-white/10 backdrop-blur-md border-b border-white/20 shadow-md;
  /* Used for the fixed top tab navigation bar (Phase 4). */
}
```

TabNav component uses `glass-nav` directly — no new CSS needed.

### Verified: RankingView background (to be removed in Phase 4)

```tsx
// src/components/ranking/RankingView.tsx line 86 [VERIFIED: codebase]
// Current:
<div className="min-h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 overflow-y-auto">

// After Phase 4: background moves to AppShell root; RankingView becomes:
<div className="overflow-y-auto">
  {/* ... same inner content ... */}
</div>
```

This is a required change — `RankingView` must not own the full-screen background in Phase 4 since `AppShell` owns it. If not changed, the ranking view will double-apply the gradient.

### Verified: MapView default export (required for React.lazy)

```tsx
// src/components/map/MapView.tsx line 13 [VERIFIED: codebase]
export default function MapView() {
```

Confirmed default export — `React.lazy(() => import('@/components/map/MapView'))` will work.

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| Tab routing via React Router | Simple `useState` tab toggle | No router installed; useState is correct for a two-tab SPA with no deep-linking requirement |
| Leaflet `when` event system | `useEffect` with `requestAnimationFrame` | React 18 patterns; hooks are the idiomatic approach with react-leaflet v4 |
| Tailwind v2 `backdrop-filter` plugin | Tailwind v3 built-in `backdrop-blur-*` | Project uses Tailwind v3.4; `backdrop-blur-md` works without plugin [VERIFIED: tailwind.config.ts — no plugins listed, Tailwind v3 handles this natively] |

---

## Codebase Audit Summary (Phase 4 pre-work status)

This section documents what Phase 4 inherits from completed phases so the planner can mark requirements as "audit + verify" rather than "build from scratch."

| Requirement | Status | Evidence |
|-------------|--------|----------|
| UX-01: Tab nav component | NOT YET BUILT | `AppShell.tsx` and `TabNav.tsx` do not exist; `App.tsx` is Phase 3 temporary wiring |
| UX-02: Glassmorphism styles | MOSTLY DONE | `.glass-card`, `.glass-nav` defined in `glass.css`; used in `RestaurantList`, `TierRow`, `RestaurantCard` |
| UX-03: Tier colors | DONE | `TIER_STYLES` in `src/constants/tierStyles.ts` fully implemented with all 7 tiers |
| UX-04: invalidateSize + rAF | NOT YET BUILT | `MapController.tsx` has no `isVisible` prop; fix must be added |
| UX-05: Mobile breakpoints | DONE (inherited) | Phase 2 layout uses `h-[50vh] lg:h-full`, `lg:w-[60%]`; Phase 4 re-exposes this |
| UX-06: Touch DnD | DONE | `TouchSensor` with `delay: 250, tolerance: 5` in `RankingView.tsx` line 28 |
| UX-07: Taxiteller badge on cards | DONE | `RestaurantCard.tsx` renders badge at lines 45-49 |
| UX-08: Vercel/Netlify build | PARTIALLY DONE | `vite build` script exists; `vercel.json` / `netlify.toml` do not exist yet |

---

## Environment Availability

Phase 4 has no new external service dependencies. All tooling is project-local.

| Dependency | Required By | Available | Version | Fallback |
|------------|-------------|-----------|---------|----------|
| Node.js + npm | `npm run build` | Implied by working Phase 1-3 | — | — |
| Vite | Production build | Installed as devDependency | ^5.4.21 | — |
| TypeScript | `tsc --noEmit` pre-build | Installed as devDependency | ^5.9.3 | — |
| Vercel CLI | UX-08 (optional) | Not checked — only config file needed | — | Netlify as alternative |

No blocking missing dependencies. The `vercel.json` and `netlify.toml` files are static JSON/TOML — no CLI needed to create them.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `requestAnimationFrame` before `invalidateSize` is sufficient to fix grey tiles | Pattern 3, Pitfall 1 | If rAF fires before layout paint on some browsers, a `setTimeout(fn, 0)` fallback may be needed. Low risk — rAF is the established community pattern. |
| A2 | `vercel.json` with `"rewrites"` array is the correct format for Vercel SPA routing | Pattern 5 | Vercel has changed this config format in the past. Alternative: `"routes"` array with `{ "src": "/(.*)", "dest": "/index.html" }`. Low risk — both formats are commonly documented. |
| A3 | TabNav `z-50` (z-index 50) is sufficient to render above Leaflet | Pitfall 6 | Leaflet z-indexes can go up to 1000+ in some setups. If overlap occurs, change to `z-[1001]`. Verify during development. |
| A4 | `RankingView`'s background gradient must be removed when `AppShell` owns the gradient | Code Examples | If not removed, double gradient appears. This is a change the planner must include explicitly in plan 04-02 task list. |

---

## Open Questions

1. **Where does `AppShell` live: `src/AppShell.tsx` or `src/components/shell/AppShell.tsx`?**
   - What we know: UI-SPEC lists both as acceptable locations.
   - What's unclear: The `src/components/layout/` directory exists (with a `.gitkeep`) — it could alternatively go there.
   - Recommendation: Use `src/components/shell/` for both `AppShell.tsx` and `TabNav.tsx`. It's more semantically clear than `layout/` and the UI-SPEC mentions it.

2. **Should `RankingView.tsx` keep its `min-h-screen bg-gradient-*` or strip it?**
   - What we know: In Phase 3, `RankingView` owns the background because `App.tsx` has no container. In Phase 4, `AppShell` owns the background.
   - What's unclear: The roadmap plans don't explicitly mention this change.
   - Recommendation: Plan 04-02 must include a task step to remove the gradient from `RankingView`'s root div. It should become `overflow-y-auto` only. The planner must include this explicitly.

---

## Security Domain

Phase 4 adds no new network calls, no user input beyond click events, and no authentication surfaces. All data is static or LocalStorage-persisted from prior phases. No ASVS categories apply to the Phase 4 delta work.

| ASVS Category | Applies | Rationale |
|---------------|---------|-----------|
| V2 Authentication | No | No auth in this project |
| V3 Session Management | No | No sessions |
| V4 Access Control | No | Single-user app |
| V5 Input Validation | No | No new user input in Phase 4 |
| V6 Cryptography | No | No new crypto operations |

---

## Sources

### Primary (HIGH confidence)
- Codebase direct read — `src/styles/glass.css`, `src/components/ranking/RestaurantCard.tsx`, `src/constants/tierStyles.ts`, `src/components/map/MapView.tsx`, `src/components/map/MapController.tsx`, `src/components/ranking/RankingView.tsx`, `src/App.tsx`, `src/main.tsx`, `tailwind.config.ts`, `vite.config.ts`, `package.json`
- `.planning/phases/04-app-shell-polish/04-UI-SPEC.md` — design contract for component specs, layouts, interaction contracts
- `.planning/STATE.md` — locked decisions (React.lazy + Suspense, invalidateSize + rAF)
- `.planning/REQUIREMENTS.md` — UX-01 through UX-08 definitions
- `.planning/phases/03-ranking-feature/03-PATTERNS.md` — established code patterns (array-join, conditional classes)

### Secondary (MEDIUM confidence)
- npm registry — verified react-leaflet@5.0.0, leaflet@1.9.4, vite@8.0.8 current versions

### Tertiary (LOW confidence / ASSUMED)
- `vercel.json` rewrites syntax — standard SPA pattern; actual Vercel docs not fetched (marked A2 in assumptions)
- `netlify.toml` redirect syntax — standard SPA pattern; actual Netlify docs not fetched
- `z-50` sufficiency vs Leaflet z-indexes — assumed based on Tailwind/Leaflet conventions (marked A3)

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages verified in package.json, npm registry checked
- Architecture: HIGH — all components exist in codebase; patterns verified by reading source files
- Pitfalls: HIGH for most; MEDIUM for z-index (A3) and vercel.json format (A2)
- Codebase pre-work audit: HIGH — all files read directly

**Research date:** 2026-04-17
**Valid until:** 2026-05-17 (stable project, no fast-moving dependencies)
