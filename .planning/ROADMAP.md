# Roadmap: RS1 Taxiteller Guide

## Overview

Four phases deliver a complete hobby SPA for RS1 cyclists. Phase 1 lays the technical foundation (scaffold, data, state, Leaflet fix). Phase 2 builds the full map feature. Phase 3 delivers the TierMaker-style drag-and-drop ranking. Phase 4 wires the app shell together with tab navigation, glassmorphism polish, and a deployable build.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Foundation** - Vite scaffold, TypeScript types, restaurant data, AppStateContext, persistence hook, Leaflet icon fix
- [ ] **Phase 2: Map Feature** - Interactive Leaflet map with 12 markers, RS1 polyline, popups, synced sidebar list, responsive layout
- [ ] **Phase 3: Ranking Feature** - dnd-kit tier board (S–F), unranked pool, cross-container drag, DragOverlay, LocalStorage, Reset button
- [ ] **Phase 4: App Shell & Polish** - Tab navigation, glassmorphism styling, invalidateSize tab fix, Vercel build config

## Phase Details

### Phase 1: Foundation
**Goal**: The project structure exists and all shared building blocks are in place so Map and Ranking phases can build without revisiting setup
**Depends on**: Nothing (first phase)
**Requirements**: FOUND-01, FOUND-02, FOUND-03, FOUND-04, FOUND-05, FOUND-06, FOUND-07
**Success Criteria** (what must be TRUE):
  1. `npm run dev` starts without errors and renders a blank React page in the browser
  2. TypeScript types `Restaurant`, `Tier`, and `UserRankings` are importable from a shared types file
  3. All 12 restaurant entries (with coordinates, name, address, rating, review snippet, `hasTaxitellerMention`) are present in `data/restaurants.ts`
  4. `AppStateContext` exposes `selectedId` and `rankings` to any component; `usePersistedRankings` reads and writes `rs1-taxiteller-rankings` in LocalStorage
  5. A Leaflet marker rendered on a throwaway test page shows its icon (no broken-image placeholder)
**Plans**: TBD

Plans:
- [ ] 01-01: Scaffold Vite + React 18 + TypeScript project, configure Tailwind CSS with backdrop-filter plugin, set up path aliases
- [ ] 01-02: Define shared TypeScript types, create `data/restaurants.ts` with all 12 entries, implement `AppStateContext` with `useReducer`, implement `usePersistedRankings` hook with schema-version field, apply Leaflet icon fix in `main.tsx`

### Phase 2: Map Feature
**Goal**: Users can view all 12 restaurants on an interactive map with RS1 route overlay, read popup details, and click a sidebar list entry to fly to that restaurant
**Depends on**: Phase 1
**Requirements**: MAP-01, MAP-02, MAP-03, MAP-04, MAP-05, MAP-06, MAP-07, MAP-08
**Success Criteria** (what must be TRUE):
  1. Opening the app shows a Leaflet map (OSM tiles) with 12 visible markers and the RS1 polyline running West to East
  2. Clicking any marker opens a popup showing name, address, star rating, review snippet, and a Taxiteller badge when applicable
  3. The sidebar lists all 12 restaurants; clicking one entry calls `flyTo` and opens that marker's popup without remounting the map
  4. On desktop (≥1024px) the map takes 60% width and the list takes 40%; on mobile the map is 50vh and the list scrolls below
**Plans**: TBD

Plans:
- [ ] 02-01: Install react-leaflet v4, configure `MapView` as `React.lazy` + `Suspense`, render OSM tile layer, add 12 `Marker` components, draw RS1 `Polyline` (restaurants sorted by longitude)
- [ ] 02-02: Add `Popup` content (name, address, rating, review snippet, Taxiteller badge), build `RestaurantList` sidebar component, implement `MapController` with `useMap()` + `flyTo`, wire list-click to `AppStateContext` `selectedId`, apply responsive layout classes
**UI hint**: yes

### Phase 3: Ranking Feature
**Goal**: Users can drag restaurants from an unranked pool into S–F tier rows, reorder within tiers, move between tiers, and have their ranking survive a page reload
**Depends on**: Phase 1
**Requirements**: RANK-01, RANK-02, RANK-03, RANK-04, RANK-05, RANK-06, RANK-07, RANK-08, RANK-09, RANK-10
**Success Criteria** (what must be TRUE):
  1. The ranking view shows 7 labeled tier rows (S through F) plus an unranked pool containing all 12 restaurants on first load
  2. A restaurant card can be dragged from the pool into any tier row and drops correctly into that tier
  3. A restaurant card can be dragged between any two tier rows, and reordered within a single tier row
  4. A `DragOverlay` ghost follows the pointer/finger during drag; dragging on mobile does not accidentally scroll the page
  5. After any drop, refreshing the page restores the exact same tier assignments from LocalStorage
  6. Clicking Reset moves all restaurants back to the unranked pool and clears LocalStorage
**Plans**: TBD

Plans:
- [ ] 03-01: Install `@dnd-kit/core` + `@dnd-kit/sortable`, configure `DndContext` with `PointerSensor` (distance: 8) + `TouchSensor` (delay: 250ms), define `TIER_STYLES` static lookup object, build `TierRow` and `UnrankedPool` components with `SortableContext`
- [ ] 03-02: Implement cross-container drag logic (`onDragEnd` handler updating `AppStateContext` rankings), add `DragOverlay` with restaurant card ghost, wire `usePersistedRankings` writes on every drop, add Reset button that clears all tier assignments
**UI hint**: yes

### Phase 4: App Shell & Polish
**Goal**: The app is a cohesive single-page experience with tab navigation, glassmorphism visual design, a working map after tab switches, and a passing production build deployable to Vercel or Netlify
**Depends on**: Phase 3
**Requirements**: UX-01, UX-02, UX-03, UX-04, UX-05, UX-06, UX-07, UX-08
**Success Criteria** (what must be TRUE):
  1. A fixed top bar shows "Karte" and "Ranking" tabs; clicking each tab shows the correct view with no full-page reload
  2. Switching to the Karte tab and back shows the map fully rendered with no grey tiles (invalidateSize fires correctly)
  3. The UI uses glassmorphism style (backdrop-blur, semi-transparent panels, rounded corners) and tier rows display their correct colors (S=coral through F=cyan)
  4. The layout is usable on a 375px-wide mobile screen with no horizontal scroll; drag-and-drop on touch devices does not conflict with page scrolling
  5. `npm run build` completes without errors and the `dist/` output serves correctly as a static site (Taxiteller badge renders on cards with `hasTaxitellerMention: true`)
**Plans**: TBD

Plans:
- [ ] 04-01: Build `AppShell` with fixed `TabNav` component, wire tab state to toggle between `MapView` (lazy) and `RankingView`, implement `invalidateSize` + `requestAnimationFrame` on map-tab activation
- [ ] 04-02: Apply glassmorphism Tailwind classes globally (backdrop-blur-md, bg-white/15, border-white/20), enforce tier color palette via `TIER_STYLES`, add Taxiteller badge to `RestaurantCard`, audit mobile breakpoints (640px, 768px, 1024px), add `vercel.json` / `netlify.toml` rewrite rule for SPA routing, run production build and fix any issues
**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 0/2 | Not started | - |
| 2. Map Feature | 0/2 | Not started | - |
| 3. Ranking Feature | 0/2 | Not started | - |
| 4. App Shell & Polish | 0/2 | Not started | - |
