---
phase: 04-app-shell-polish
plan: 01
subsystem: shell
tags: [app-shell, tab-nav, leaflet, react-lazy, glassmorphism]
dependency_graph:
  requires: []
  provides: [AppShell, TabNav, MapController-invalidateSize]
  affects: [src/App.tsx, src/components/map/MapView.tsx, src/components/map/MapController.tsx, src/components/ranking/RankingView.tsx]
tech_stack:
  added: []
  patterns: [CSS-display-toggle, React.lazy+Suspense, requestAnimationFrame-invalidateSize]
key_files:
  created:
    - src/components/shell/TabNav.tsx
    - src/components/shell/AppShell.tsx
  modified:
    - src/App.tsx
    - src/components/map/MapController.tsx
    - src/components/map/MapView.tsx
    - src/components/ranking/RankingView.tsx
decisions:
  - CSS display toggle (hidden/block) used instead of conditional rendering to preserve Leaflet map instance and DnD state across tab switches
  - React.lazy used for MapView to defer Leaflet window access until map tab is rendered
  - requestAnimationFrame defers invalidateSize until after browser layout so Leaflet reads real pixel dimensions
  - AppShell owns the background gradient; RankingView stripped of its duplicate gradient
  - Default tab is 'karte' (map first)
metrics:
  duration: ~15 minutes
  completed: 2026-04-17
  tasks_completed: 2
  files_changed: 6
---

# Phase 04 Plan 01: App Shell + Tab Navigation Summary

**One-liner:** Fixed glassmorphism TabNav with CSS display-toggle tab switching, React.lazy MapView, and requestAnimationFrame invalidateSize for grey-tile prevention.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Create TabNav and AppShell, wire App.tsx | 095ec65 | TabNav.tsx, AppShell.tsx, App.tsx |
| 2 | Add invalidateSize to MapController, strip RankingView background | 04e2ede | MapController.tsx, MapView.tsx, RankingView.tsx |

## What Was Built

### TabNav (`src/components/shell/TabNav.tsx`)
Fixed glassmorphism navigation bar using the pre-existing `glass-nav` CSS class. Renders Karte and Ranking tab buttons with full ARIA attributes (`role="navigation"`, `role="tablist"`, `role="tab"`, `aria-selected`). Active tab uses `border-b-2 border-[#38D9A9]` accent; inactive uses `text-white/50`. Array-join pattern for conditional classes per project convention.

### AppShell (`src/components/shell/AppShell.tsx`)
Root shell component owning tab state (`useState<Tab>('karte')`), background gradient, and TabNav. Uses CSS `hidden`/`block` display toggle (not conditional rendering) to keep both view instances mounted. MapView loaded via `React.lazy` with `MapSkeleton` Suspense fallback. Passes `isVisible={activeTab === 'karte'}` to MapView. Content area uses `pt-12` to clear 48px TabNav; map container is `h-[calc(100vh-3rem)]`.

### MapController invalidateSize (`src/components/map/MapController.tsx`)
Added `isVisible?: boolean` prop and a second `useEffect` that fires `requestAnimationFrame(() => map.invalidateSize())` when `isVisible` transitions to true. The rAF defers the call until after browser layout, ensuring Leaflet reads real pixel dimensions rather than zero. The existing selectedId/flyTo effect is untouched.

### MapView prop forwarding (`src/components/map/MapView.tsx`)
Added `MapViewProps` interface and `isVisible?: boolean` parameter. Forwards `isVisible` to `MapController`. `export default` preserved for React.lazy compatibility.

### RankingView background removal (`src/components/ranking/RankingView.tsx`)
Stripped `min-h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900` from root div, leaving only `overflow-y-auto`. AppShell now owns the gradient; no duplication.

### App.tsx rewiring
Replaced Phase 3 temporary `RankingView` render with `AppShell` inside `AppContextProvider`.

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — all data flows are wired. Both views render real data from AppContext/localStorage.

## Threat Flags

No new network endpoints, auth paths, file access patterns, or schema changes introduced. Phase 4 adds no new trust boundaries (as documented in the plan's threat model).

## Self-Check: PASSED

Files exist:
- src/components/shell/TabNav.tsx: FOUND
- src/components/shell/AppShell.tsx: FOUND
- src/App.tsx: FOUND (modified)
- src/components/map/MapController.tsx: FOUND (modified)
- src/components/map/MapView.tsx: FOUND (modified)
- src/components/ranking/RankingView.tsx: FOUND (modified)

Commits:
- 095ec65: feat(04-01): create TabNav, AppShell, wire App.tsx
- 04e2ede: feat(04-01): add invalidateSize+rAF to MapController, forward isVisible, strip RankingView gradient

TypeScript: `npx tsc --noEmit` exits with code 0 (verified after each task).
