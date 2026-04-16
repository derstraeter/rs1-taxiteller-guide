---
phase: 02-map-feature
plan: 01
subsystem: map
tags: [leaflet, react-leaflet, glassmorphism, responsive-layout, polyline, markers]
dependency_graph:
  requires: [01-02]
  provides: [MapView, MapController, MapSkeleton, glassmorphism-popup-styles, responsive-split-layout]
  affects: [src/App.tsx, src/styles/glass.css]
tech_stack:
  added: [react-leaflet MapContainer, TileLayer, Marker, Popup, Polyline, useMap]
  patterns: [React.lazy+Suspense, render-null controller, markerRef map, flyTo+moveend popup pattern]
key_files:
  created:
    - src/components/map/MapSkeleton.tsx
    - src/components/map/MapController.tsx
    - src/components/map/MapView.tsx
  modified:
    - src/App.tsx
    - src/styles/glass.css
decisions:
  - "MapView uses React.lazy + Suspense to defer Leaflet module evaluation (prevents SSR/window access)"
  - "MapController uses prevIdRef guard to skip duplicate selectedId triggers"
  - "markerRefs passed as MutableRefObject from MapView to MapController for popup auto-open after flyTo"
  - "map.once('moveend') pattern for popup open after animation — not setTimeout"
  - "Module-level MAP_CENTER and MAP_ZOOM constants prevent MapContainer immutability issues"
  - "Popup glassmorphism uses raw CSS on .leaflet-popup-content-wrapper (not @apply) — Leaflet injects outside React tree"
metrics:
  duration: "~15 minutes"
  completed: "2026-04-16T09:57:07Z"
  tasks_completed: 2
  files_created: 3
  files_modified: 2
---

# Phase 02 Plan 01: Map Components and Responsive Layout Summary

**One-liner:** Interactive Leaflet map with 12 restaurant markers, west-to-east RS1 polyline, glassmorphism popups, flyTo controller, and responsive 60/40 desktop / 50vh mobile split layout.

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Create MapSkeleton, MapController, MapView | 994503c | src/components/map/MapSkeleton.tsx, MapController.tsx, MapView.tsx |
| 2 | Update App.tsx + popup glass styles | 6147e54 | src/App.tsx, src/styles/glass.css |

## What Was Built

### MapSkeleton.tsx
Simple fallback component rendered by `Suspense` while the Leaflet bundle loads. Shows a dark blue background with centered "Karte wird geladen…" text — matches map column dimensions so layout does not shift.

### MapController.tsx
Render-null component mounted inside `MapContainer`. Watches `selectedId` from `useAppState()`. When a new restaurant is selected:
1. Guards against duplicate triggers with `prevIdRef`
2. Calls `map.flyTo([lat, lon], 14)` for street-level zoom
3. After animation: `map.once('moveend')` → `markerRefs.current.get(selectedId)?.openPopup()`

### MapView.tsx
Default export (required for `React.lazy`). Contains:
- `MapContainer` with OSM TileLayer at module-level `MAP_CENTER=[51.54, 7.23]` zoom 10
- 12 `<Marker>` components, each with ref stored in `markerRefs`, click handler dispatching `selectRestaurant(r.id)`, and `<Popup>` with full glassmorphism popup content (name, city/address, star rating, 2-line review snippet, optional Taxiteller badge)
- `<Polyline>` with positions sorted west-to-east by longitude
- `<MapController markerRefs={markerRefs} />` for programmatic flyTo

### App.tsx
Replaced placeholder heading with responsive split layout:
- Root: `flex flex-col lg:flex-row h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900`
- Map column: `h-[50vh] lg:h-full w-full lg:w-[60%] relative flex-none` — Suspense-wrapped lazy MapView
- Sidebar column: `flex-1 lg:w-[40%] h-full flex flex-col overflow-hidden` — placeholder for Plan 02-02 RestaurantList

### glass.css
Appended Leaflet popup glassmorphism overrides after existing `.glass-card` and `.glass-nav` rules:
- `.leaflet-popup-content-wrapper`: `rgba(255,255,255,0.2)` background, `blur(12px)` backdrop filter (both prefixed and unprefixed), `border-radius: 12px`, dark shadow
- `.leaflet-popup-tip`: matching translucent background

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

The sidebar column in `src/App.tsx` is intentionally empty with a comment `{/* RestaurantList will be added in Plan 02-02 */}`. This is a planned stub — Plan 02-02 wires `RestaurantList` into this slot.

## Threat Flags

No new threat surface introduced beyond what is modeled in the plan's threat register (T-02-01 through T-02-04). All tile URL, selectedId dispatch, and popup content patterns match the mitigations documented in the plan.

## Self-Check: PASSED

| Item | Status |
|------|--------|
| src/components/map/MapSkeleton.tsx | FOUND |
| src/components/map/MapController.tsx | FOUND |
| src/components/map/MapView.tsx | FOUND |
| src/App.tsx | FOUND |
| src/styles/glass.css | FOUND |
| commit 994503c (Task 1) | FOUND |
| commit 6147e54 (Task 2) | FOUND |
