# Technology Stack

**Project:** RS1 Taxiteller Guide
**Researched:** 2026-04-14
**Confidence note:** WebSearch and WebFetch were unavailable during this research session. All versions and rationale are based on training data (cutoff August 2025). Mark version pinning as LOW confidence and verify with `npm info <package> version` before scaffolding.

---

## Recommended Stack

### Core Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| React | 18.3.x | UI rendering | Mandated by project constraints. Concurrent mode, automatic batching, `useId` for accessible DnD. |
| TypeScript | 5.4.x | Type safety | Vite scaffolds TS out of the box; catches lat/lng coordinate type errors early. |
| Vite | 5.x | Dev server & build | Mandated. Sub-second HMR, native ESM, minimal config for a pure SPA. |
| Tailwind CSS | 3.4.x | Utility styling | Mandated. `backdrop-blur`, `bg-white/10`, `saturate-*` utilities cover glassmorphism without custom CSS overhead. |

### Map Layer

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Leaflet | 1.9.x | Core map engine | No API key, OSM tiles, mature, < 40 KB gzip. Mandated by project. |
| react-leaflet | 4.2.x | React bindings for Leaflet | Version 4 is the React 18-compatible release. Version 3 supports only React 17; version 4 rewrote the hook architecture for concurrent mode safety. Peer dependency: `react >= 18`. |
| leaflet CSS | (bundled with leaflet) | Map tile rendering | Must be imported once globally (`import 'leaflet/dist/leaflet.css'`). Missing this import is the single most common Leaflet setup bug. |

**Confidence:** MEDIUM — react-leaflet 4.x React 18 support is well-documented in its changelog. Exact patch version (4.2.x) should be verified against current npm.

**What NOT to use:**
- `react-leaflet` v3 — React 17-only, missing `useMap` hook stability under concurrent mode.
- `@react-google-maps/api` — Requires paid API key. Out of scope per PROJECT.md.
- `maplibre-gl` / `mapbox-gl` — Overkill for a 12-marker static route app. Adds ~300 KB bundle cost for zero gain.

### Drag & Drop

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| @dnd-kit/core | 6.1.x | DnD engine | See detailed rationale below. |
| @dnd-kit/sortable | 8.0.x | Sortable list preset | Used for the unranked restaurant pool. |
| @dnd-kit/utilities | 3.2.x | CSS transform helpers | `CSS.Transform.toString` for smooth drag animations. |

**Detailed DnD Library Rationale**

Three realistic candidates exist. Here is the evidence-based comparison:

**react-beautiful-dnd (Atlassian)**
- Status: Officially deprecated by Atlassian as of 2022. The repository is in maintenance mode with no new features.
- React 18 support: Partial. Known issues with `StrictMode` double-invocation in React 18 — drags fire incorrectly in development. Workarounds exist but require hacks.
- Verdict: Do not use. Deprecated upstream, StrictMode issues, no active development.

**@hello-pangea/dnd**
- What it is: Community fork of react-beautiful-dnd, specifically created to fix the React 18 StrictMode bug.
- Status: Actively maintained as of mid-2025. Drop-in replacement API — zero migration cost if you know react-beautiful-dnd.
- React 18 support: Full. The StrictMode double-invocation bug is patched.
- Accessibility: Keyboard navigation inherited from the original (good baseline).
- Limitation: Still a list-only paradigm. Column-to-column movement (exactly what a TierMaker board needs — dragging a restaurant from pool into S/A/B/C/D/F tiers) requires two separate `Droppable` lists and is the primary use case the library was designed for.
- Confidence: MEDIUM.

**@dnd-kit/core + @dnd-kit/sortable**
- Status: Actively developed. Last major release (6.x core) in 2024. Used in production by Shopify, Linear, and others.
- React 18 support: Full, built from scratch for React 18. No StrictMode issues.
- Accessibility: Built-in ARIA announcements, keyboard navigation (arrow keys to move items), screen reader support — the most accessible DnD library in the React ecosystem.
- Architecture: Composable sensor/modifier/collision detection primitives. More boilerplate than @hello-pangea/dnd, but gives precise control over cross-container drag (pool → tier row → pool = exactly the TierMaker pattern).
- Bundle size: ~10 KB gzip for core + sortable combined. react-beautiful-dnd was ~30 KB.
- TypeScript: Full first-class types, no DefinitelyTyped required.
- Limitation: No out-of-the-box "restricted-to-axis" or "between two lists" shortcut — you compose it. For this project the composition is ~50 lines of setup code, not a blocker.

**Recommendation: @dnd-kit** over @hello-pangea/dnd for this project because:
1. The TierMaker pattern (many tier rows + one unranked pool, items move freely between any container) maps cleanly to `DndContext` with multiple `Droppable` zones — this is dnd-kit's primary design target.
2. React 18 StrictMode works without workarounds.
3. Accessibility is a first-class concern, not a bolt-on.
4. Active upstream development vs. a community maintenance fork.
5. Smaller bundle.

@hello-pangea/dnd is the right choice only if you are migrating an existing react-beautiful-dnd codebase. Starting fresh, dnd-kit wins.

### Glassmorphism / Apple Liquid Glass Design

| Approach | Tool | Notes |
|----------|------|-------|
| Card backgrounds | Tailwind utilities | `bg-white/10 dark:bg-white/5 backdrop-blur-md border border-white/20` |
| Tier row glass | Tailwind utilities | `bg-white/15 backdrop-blur-sm rounded-2xl shadow-lg` |
| Background gradient | Tailwind + custom CSS var | `bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900` as body background |
| Saturate boost | Tailwind utility | `saturate-150` on blur containers enhances the glass feel |
| iOS-style blur intensity | Tailwind + custom plugin | `backdrop-blur-xl` (24px) matches Apple's standard. If you need non-standard values, add `theme.extend.backdropBlur` in tailwind.config.ts. |

**Custom CSS needed (minimal):** Only for non-standard blur radii or the `@supports (backdrop-filter: blur())` fallback for Firefox. Firefox 103+ supports `backdrop-filter` natively (no prefix), so the fallback is optional for a personal project.

**What NOT to do:**
- Do not reach for a glassmorphism component library (e.g., `react-glassmorphism`) — they are unmaintained and add ~50 KB for utilities Tailwind already provides.
- Do not use `filter: blur()` on the element itself — it blurs the content, not the background. Always use `backdrop-filter: blur()`.

### Persistence

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Native localStorage | Browser API | Tier ranking persistence | No library needed. A thin custom hook (`useLocalStorage<T>`) typed with TypeScript generics is 20 lines and has zero dependencies. |

**Do not use:** `localforage` — overkill, adds IndexedDB async complexity for data that fits in a simple JSON string. `zustand/persist` — adds a state management library that is not needed for this scope.

Pattern:
```typescript
// hooks/useLocalStorage.ts
function useLocalStorage<T>(key: string, initialValue: T) {
  const [stored, setStored] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = (value: T) => {
    setStored(value);
    window.localStorage.setItem(key, JSON.stringify(value));
  };

  return [stored, setValue] as const;
}
```

### State Management

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| React built-ins (`useState`, `useReducer`, `useContext`) | — | App state | The app has two main state slices: map selection (which marker is active) and tier rankings. Both fit comfortably in component state + context. No external state library warranted. |

**Do not use:** Redux Toolkit, Zustand, Jotai — all correct tools for larger apps, all unnecessary overhead for a 12-item single-user SPA. The complexity cost outweighs the benefit.

### Build & Deployment

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Vite | 5.x | Build tool | Mandated. `vite build` produces a static `dist/` folder. |
| Vercel / Netlify | — | Hosting | Both support static SPA routing via `_redirects` (Netlify) or `vercel.json` rewrite rules. No server configuration needed. |

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| DnD | @dnd-kit | @hello-pangea/dnd | Community maintenance fork of deprecated lib; dnd-kit has stronger upstream and better cross-container primitives |
| DnD | @dnd-kit | react-beautiful-dnd | Deprecated by Atlassian, React 18 StrictMode bug |
| Map | react-leaflet v4 | react-leaflet v3 | React 17-only peer dep |
| Map | Leaflet | Mapbox GL / MapLibre | No API key needed; 12 static markers don't justify the bundle cost |
| Styling | Tailwind utilities | react-glassmorphism library | Unmaintained, redundant with Tailwind |
| State | React built-ins | Zustand / Redux | Over-engineering for a 12-item single-user app |
| Persistence | Custom hook | localforage | Async complexity not needed for small JSON payload |

---

## Installation

```bash
# Scaffold with Vite
npm create vite@latest rs1-taxiteller -- --template react-ts
cd rs1-taxiteller

# Tailwind
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

# Map
npm install leaflet react-leaflet
npm install -D @types/leaflet

# Drag & Drop
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

No additional type packages needed for dnd-kit (ships its own types) or Tailwind.

---

## Vite Config Notes

Leaflet requires a special Vite alias to resolve its default icon paths — otherwise marker icons show as broken images:

```typescript
// vite.config.ts — add to resolve.alias
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // No alias needed in Leaflet 1.9+ with react-leaflet 4.x
  // if you use L.Icon.Default.mergeOptions() pattern in a setup file.
})
```

The icon fix in react-leaflet 4.x is handled by calling:
```typescript
// src/leafletIconFix.ts — import once in main.tsx
import L from 'leaflet';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({ iconUrl, iconRetinaUrl, shadowUrl });
```

This is the standard Vite + Leaflet fix and has been stable across all Vite versions.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Core (React 18, Vite 5, Tailwind 3, TS 5) | HIGH | Stable, widely documented, no breaking changes expected |
| react-leaflet v4 React 18 support | MEDIUM | Documented in v4 changelog; exact patch version needs npm verification |
| dnd-kit React 18 + TierMaker suitability | MEDIUM | Architecture well-documented; exact package versions need npm verification |
| @hello-pangea/dnd deprecation status of original | HIGH | Atlassian deprecation is public and confirmed |
| Glassmorphism via Tailwind utilities | HIGH | `backdrop-blur`, `bg-white/X` opacity syntax stable since Tailwind 3.0 |
| localStorage custom hook pattern | HIGH | Native browser API, no library dependency |
| Leaflet icon Vite fix | HIGH | Well-known, stable workaround documented in react-leaflet docs |

---

## Sources

- Training data (cutoff August 2025) — versions should be verified with `npm info <package> version` before install
- react-leaflet changelog: https://react-leaflet.js.org/docs/start-changelog/ (verify current v4 patch)
- dnd-kit documentation: https://docs.dndkit.com/
- @hello-pangea/dnd: https://github.com/hello-pangea/dnd
- Atlassian deprecation notice: https://github.com/atlassian/react-beautiful-dnd (repository archived)
- Tailwind backdrop-filter: https://tailwindcss.com/docs/backdrop-blur
