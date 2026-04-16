---
phase: 02-map-feature
plan: 02
subsystem: sidebar
tags: [restaurant-list, sidebar, click-to-fly, glassmorphism, accessibility]
dependency_graph:
  requires: [02-01]
  provides: [RestaurantList, RestaurantListItem, sidebar-wiring]
  affects: [src/App.tsx]
tech_stack:
  added: []
  patterns: [useAppState dispatch, glassmorphism list items, keyboard accessibility]
key_files:
  created:
    - src/components/restaurants/RestaurantList.tsx
    - src/components/restaurants/RestaurantListItem.tsx
  modified:
    - src/App.tsx
decisions:
  - "List items are glass cards (bg-white/10 + backdrop-blur-md + border) over anthracite #2e2e2e sidebar bg"
  - "Selected state: teal left border (border-[#38D9A9]) + bg-white/20 — unselected: border-white/20"
  - "gap-2 + p-3 on ul replaces divide-y — each item is visually independent"
  - "Click-to-fly wired through AppStateContext: selectRestaurant(r.id) -> MapController flyTo -> popup open"
  - "Popup text changed from white to dark grays (text-gray-900/600/500) for contrast on light glassmorphism bg"
  - "Polyline removed per user feedback during human verification checkpoint"
  - "Sidebar bg changed to #2e2e2e anthracite per user feedback"
metrics:
  duration: "~25 minutes including checkpoint feedback loop"
  completed: "2026-04-16T11:30:00Z"
  tasks_completed: 3
  files_created: 2
  files_modified: 1
---

# Phase 02 Plan 02: Restaurant Sidebar List Summary

**One-liner:** Scrollable restaurant sidebar with glass-card items, click-to-fly map wiring, teal selected state, and keyboard accessibility — with user-approved anthracite background and dark popup text contrast fixes.

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Create RestaurantListItem and RestaurantList | afc7602 | RestaurantList.tsx, RestaurantListItem.tsx |
| 2 | Wire RestaurantList into App.tsx sidebar | 0dc9561 | src/App.tsx |
| 3 | Human verification checkpoint | approved | — |

## What Was Built

### RestaurantListItem.tsx
Individual restaurant list item rendered as a glass card (`bg-white/10 backdrop-blur-md border border-white/20 rounded-xl`). Shows amber star rating, restaurant name + city, and optional teal "Taxiteller" pill badge. Clicking dispatches `selectRestaurant(r.id)` into `AppStateContext`, which triggers `MapController` to fly the map to that restaurant and open its popup. Selected state: 3px teal left border + `bg-white/20`. Keyboard accessible (tabIndex, role="button", aria-pressed, Enter/Space handlers).

### RestaurantList.tsx
Glass-card panel wrapping all 12 `RestaurantListItem` components in a scrollable `<ul>` with `gap-2 p-3` spacing (each item is its own card, no dividers). Fixed "Restaurants" heading with `border-b border-white/20` separator.

### App.tsx updates
- `<RestaurantList />` wired into sidebar column
- Sidebar background set to `bg-[#2e2e2e]` (anthracite, per user feedback)

## Post-Checkpoint Fixes Applied

| Issue | Fix |
|-------|-----|
| Polyline unwanted | Removed `<Polyline>` and `polylinePositions` from MapView.tsx |
| White popup text on light glass bg | Changed popup text from white to `text-gray-900/600/500` |
| Sidebar purple (from app gradient) | Added `bg-[#2e2e2e]` to sidebar column |
| List items flat | Converted to glass cards with `backdrop-blur-md` + border + rounded-xl |

## Self-Check: PASSED

| Item | Status |
|------|--------|
| src/components/restaurants/RestaurantList.tsx | FOUND |
| src/components/restaurants/RestaurantListItem.tsx | FOUND |
| src/App.tsx contains RestaurantList | FOUND |
| Human verification | APPROVED |
