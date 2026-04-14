# Feature Landscape

**Domain:** Interactive map + tier-ranking SPA (personal hobby app)
**Project:** RS1 Taxiteller Guide
**Researched:** 2026-04-14
**Confidence:** HIGH for dnd-kit and Leaflet patterns (well-documented libraries, stable APIs); MEDIUM for TierMaker-style UX conventions (pattern-based reasoning from established apps)

---

## Table Stakes

Features users expect. Missing = app feels broken or incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Map with all restaurant markers visible on load | Core promise of the app; blank map = broken | Low | Leaflet with static GeoJSON. All 12 markers fit in one viewport roughly centered on RS1 |
| RS1 route as polyline | Without route context, the map is just a generic restaurant map | Low | Static array of lat/lng points; Leaflet `L.polyline()`. Style in route color (e.g. red/orange) |
| Marker popup: name, address, rating, review snippet | Standard map app expectation; markers without labels feel unfinished | Low | Leaflet's built-in popup API handles this. Taxiteller badge visible here |
| Tier board with labeled rows (S through F) | The defining UI of a tier list; without labeled rows it's just a list | Low | Seven rows, static labels. dnd-kit `SortableContext` per row |
| Unranked pool below (or beside) tier board | Where restaurants start before being dragged into tiers | Low | Another `SortableContext` zone. All 12 items start here |
| Drag restaurant card from pool into a tier row | Core interaction; the whole point of the tier feature | Medium | dnd-kit `DndContext` with `useDraggable` / `useDroppable`. Cross-container move logic needed |
| Drag to reorder within a tier row | Expected from TierMaker; rows without reorder feel broken | Medium | Same dnd-kit setup; `arrayMove` on drop within same container |
| LocalStorage persistence on every drop | Rankings must survive page refresh; otherwise the work is lost | Low | `useEffect` on rankings state → `localStorage.setItem('rs1-taxiteller-rankings', JSON.stringify(...))` |
| Reset button that returns all cards to pool | Standard tier-list feature; needed to start over | Low | Clear localStorage key + reset state |
| Tab navigation: Map tab / Ranking tab (mobile) | On mobile, both panels can't coexist; tabs are the standard pattern | Low | Simple state toggle, CSS show/hide. CSS transitions optional |
| Clicking a restaurant in the list/tier focuses map marker | Bidirectional sync is expected in map+list combos | Low | Call `marker.openPopup()` and `map.panTo()` on click |
| Responsive layout: stacked on mobile, side-by-side on desktop | App must be usable on a phone (cyclist use case) | Low | Tailwind `md:flex` split. Map 60%, sidebar 40% on desktop |

---

## Differentiators

Features that go beyond baseline expectations. Not required, but add meaningful value for this specific use case.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Taxiteller badge on restaurant cards and popups | Core concept of the app — highlights which places explicitly serve the regional dish | Low | Static boolean flag per restaurant; a small colored badge/chip |
| Visual highlight: map marker changes color when restaurant is ranked | Shows at-a-glance which stops you've already ranked while looking at the map | Medium | Requires syncing rankings state to Leaflet marker icons. Use `L.divIcon` with dynamic className |
| Drag preview / ghost card while dragging | Users expect to see what they're moving; TierMaker has this | Medium | dnd-kit `DragOverlay` component renders a floating clone during drag |
| Drop zone highlight on hover | Tier rows light up when a draggable hovers over them | Low | dnd-kit `useDroppable` provides `isOver` boolean; apply highlight class |
| Touch drag support (mobile) | Cyclists likely use phones; touch drag is essential for the ranking feature | Medium | dnd-kit's `@dnd-kit/sensors` includes `TouchSensor` — must be explicitly added alongside `PointerSensor` |
| Keyboard accessibility for drag and drop | Good practice; users can navigate and rank without a mouse | Medium | dnd-kit `KeyboardSensor` + `sortableKeyboardCoordinates`. Space to pick up, arrow keys to move, Space/Enter to drop, Escape to cancel |
| Glassmorphism card design (Apple Liquid Glass aesthetic) | Matches the stated design goal; gives a polished feel distinct from generic apps | Low-Medium | Tailwind `backdrop-blur`, `bg-white/20`, `border border-white/30`. Performance: test on mid-range Android |
| Route-aware marker ordering (West to East by longitude) | Makes geographic sense for cyclists; natural reading order on the map | Low | Sort restaurant data array by `lng` at build time, not runtime |
| Map auto-fits bounds to show all 12 markers on load | Better than a hardcoded center/zoom that may cut off edge restaurants | Low | Leaflet `map.fitBounds(L.featureGroup(markers).getBounds())` |
| Tier row color coding (S=gold, A=green, …, F=red) | Standard TierMaker visual language; users recognize it immediately | Low | Tailwind color classes per row in static config |

---

## Anti-Features

Things to deliberately NOT build for a personal project of this scope.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Search / filter by name or cuisine | Only 12 restaurants; a search box adds code complexity for zero benefit | Rely on visual scan; 12 items fit in one scroll |
| Marker clustering | Clustering logic (e.g. Leaflet.markercluster) adds a dependency for 12 markers that don't meaningfully overlap | Show all 12 markers directly; they span ~100 km of route |
| User accounts / auth | Explicitly out of scope; personal app | LocalStorage is the right call |
| Backend / API | Explicitly out of scope | Static data file (JSON/TS const) |
| Import / export tier rankings (JSON, image) | TierMaker offers this; overkill for a personal single-user app | Reset button is sufficient |
| Share tier list via URL | Requires encoding state in URL params; adds complexity; no audience | Skip entirely |
| Custom tier labels / adding tiers | TierMaker supports this; not needed when S–F is the fixed domain | Hardcode 7 rows |
| Restaurant data editing UI | Explicitly out of scope | Edit the static data file directly |
| Directions / routing to restaurants | Out of scope for a cycling overview app | Link to Google Maps from popup as a low-effort alternative |
| Animations/transitions beyond CSS | Framer Motion or similar adds bundle size; CSS transitions handle 90% | Use `transition-all duration-200` in Tailwind |
| Dark mode toggle | Design is already glassmorphism (looks good in both contexts); toggle adds state | Ship one theme; glassmorphism reads fine in most lighting |
| Offline PWA / service worker | Tiles will cache naturally; full PWA adds build complexity | Static SPA on Vercel with default caching headers is sufficient |

---

## Feature Dependencies

```
Route polyline → Map init (needs map instance first)
Restaurant markers → Map init
Marker popup → Restaurant markers
Map pan on list click → Restaurant markers + list render
Drag to tier → Pool render (items must exist in pool first)
Reorder within tier → Drag to tier (items must be in a tier)
LocalStorage save → Rankings state (must have state to persist)
LocalStorage load → App init (must hydrate before first render)
Reset button → LocalStorage save + Rankings state
Ranked marker color → Rankings state + Marker layer
Keyboard DnD → DnD sensors config (same DndContext, just add KeyboardSensor)
Touch DnD → DnD sensors config (add TouchSensor with activation delay)
Drag overlay → DnD context (needs DragOverlay portal)
```

---

## UX Patterns: Drag and Drop Tier Lists

### Interaction model (TierMaker pattern)

- Cards start in an unranked pool at the bottom (or right panel)
- User drags a card up into any tier row
- Card snaps into position within the row
- Other cards in the row shift to make space (animated)
- Dropping outside a valid zone returns card to origin (or to pool if no home)
- Rows accept unlimited items (they grow horizontally, then wrap — or scroll)

### dnd-kit specifics (HIGH confidence — official docs)

- `DndContext` wraps the entire board (tiers + pool are siblings)
- Each tier row and the pool are separate `SortableContext` containers
- `useSortable` hook on each card handles both drag and drop
- `onDragEnd` event fires with `active` (dragged item) and `over` (drop target container or item) — cross-container logic: detect if `over` container differs from `active` container, move item between arrays
- `DragOverlay` renders a portal-based ghost at cursor position during drag — use same card component with `pointer-events: none`
- `arrayMove` from `@dnd-kit/sortable` handles same-container reorder
- Sensors to include: `PointerSensor` (mouse + stylus), `TouchSensor` (mobile — set `activationConstraint: { delay: 250, tolerance: 5 }` to avoid conflict with scroll), `KeyboardSensor` (accessibility)

### Keyboard accessibility (dnd-kit)

- `KeyboardSensor` with `sortableKeyboardCoordinates` from `@dnd-kit/sortable`
- Space bar: pick up / drop item
- Arrow keys: move through positions and containers
- Escape: cancel drag, return to origin
- Screen reader announcements: provide `announcements` prop to `DndContext` with descriptive strings (e.g. "Moved Taverna Olympia to S tier, position 1 of 3")
- Focus management: after drop, focus should remain on the moved card

### Touch support

- `TouchSensor` is required explicitly — `PointerSensor` alone handles touch on some browsers but not reliably
- `activationConstraint: { delay: 250, tolerance: 5 }` prevents accidental drag on scroll gesture
- Cards need a minimum touch target of 44x44px (WCAG 2.5.5)
- On mobile, dragging within a scrollable container conflicts with page scroll — the activation delay resolves most cases; consider a dedicated drag handle icon on the card

### Visual feedback checklist

| State | Visual | Implementation |
|-------|--------|----------------|
| Idle card | Normal card, cursor `grab` | CSS `cursor: grab` |
| Picked up (source) | Slight opacity reduction (0.4) + placeholder outline | dnd-kit `isDragging` boolean from `useSortable` |
| Drag overlay (ghost) | Full opacity clone, slight scale-up (1.05), box shadow | `DragOverlay` + CSS transform |
| Drop zone hover | Row background lightens / border highlighted | dnd-kit `isOver` from `useDroppable` |
| Drop success | Card snaps into place | CSS transition on transform |
| Invalid drop | Card returns to origin with animation | CSS transition, `onDragCancel` handler |

---

## UX Patterns: Map (Leaflet + OpenStreetMap)

### Initialization

- Lazy-load Leaflet: dynamic import or defer script — avoids SSR issues in React
- Initialize map in `useEffect` with `[]` dependency, check for existing instance to prevent double-init (React StrictMode double-fires effects in dev)
- `map.fitBounds()` on all marker positions — better than hardcoded center/zoom
- Tile layer: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` with attribution (required by OSM)

### Markers for 12 restaurants

- Custom `L.divIcon` markers allow CSS styling (glassmorphism, color state)
- Standard `L.marker` with `L.icon` works fine for static designs
- No clustering needed at 12 items over 100 km — markers won't overlap
- Add a numbered or named label inside the marker icon for quick identification

### Route polyline

- `L.polyline(coordinates, { color: '#FF6B35', weight: 4, opacity: 0.8 })` — use the RS1's orange/red branding color
- Add to map before markers so markers render on top
- Coordinates: array of `[lat, lng]` pairs, sorted West to East by longitude

### Popups

- Leaflet's built-in popup: `marker.bindPopup(htmlString)` — sufficient for name + address + rating + snippet
- `maxWidth: 260` keeps popups readable on mobile
- `closeOnClick: false, autoClose: false` if you want multiple popups open (not recommended for 12 markers — use default single-popup behavior)
- Taxiteller badge in popup: a `<span>` with inline style or a class from a CSS file (Leaflet popups are outside React's render tree)

### Map + list sync

- Store marker references in a `Map<restaurantId, L.Marker>` ref
- On list item click: `markerRef.get(id)?.openPopup(); map.panTo(latlng, { animate: true })`
- On marker click: highlight corresponding list item (add CSS class via DOM or via React state if list re-renders cheaply)

### Mobile map UX

- `dragging` and `scrollWheelZoom` work on touch by default in Leaflet
- Two-finger zoom on mobile is default and correct
- Map height on mobile: `height: calc(100vh - tabBarHeight)` — use a CSS custom property
- Tap on marker opens popup; ensure popup close button is `min-width: 44px` (tap target)
- `tap: true` (Leaflet default) handles single-tap popup on iOS

---

## UX Patterns: Mobile Split Layout

### Strategy for this app

- Mobile (< 768px): single panel at a time, tab bar at bottom (Map | Ranking)
- Tablet (768px–1023px): stacked vertically (map on top, ranking below) or tabs if space is tight
- Desktop (>= 1024px): horizontal split, map 60% left, ranking sidebar 40% right

### Tab bar (mobile)

- Fixed to bottom of screen (`position: fixed; bottom: 0`) to be thumb-reachable
- Two tabs: "Karte" and "Ranking"
- Active tab: bold or underlined; inactive: muted
- Tab bar height: ~56px; subtract from map/panel height via CSS variable
- Avoid top tabs on mobile — bottom nav is the iOS/Android convention for primary navigation between panels

### Ranking panel on mobile

- Full viewport height minus tab bar
- Tier board scrolls vertically within the panel (overflow-y: auto)
- Pool section is sticky at bottom of the ranking panel, or fixed above the tab bar — prevents needing to scroll to find unranked cards
- Card size on mobile: wider, shorter cards (more like chips) to fit more items visible without scrolling

### Glassmorphism on mobile performance

- `backdrop-filter: blur()` is GPU-accelerated on modern iOS (Safari 14+) and Chrome Android
- Test on mid-range Android — blur radius above 16px can cause paint lag
- Fallback: if `@supports not (backdrop-filter: blur(1px))`, use `background: rgba(255,255,255,0.85)` solid semi-transparent
- Avoid nesting multiple backdrop-filter elements — compositing cost multiplies

---

## MVP Recommendation

Given 12 restaurants, personal use, and the stated tech constraints, the MVP scope is tight and achievable.

**Must ship in MVP:**
1. Map with all 12 markers, RS1 polyline, popup on tap/click
2. Tier board (S–F) with unranked pool
3. Drag and drop: pool → tier, within tier (mouse + touch)
4. LocalStorage persistence + reset
5. Tab navigation on mobile
6. Map/list click sync
7. Taxiteller badge

**Defer to post-MVP (low value for personal use):**
- Keyboard accessibility for DnD (meaningful if sharing, less critical for solo use — but low complexity, worth adding)
- Ranked marker color sync (nice visual, medium complexity — post-MVP)
- Drag overlay ghost (polish, but `DragOverlay` is ~10 lines with dnd-kit)

**Never build:**
- Everything in the Anti-Features table above

---

## Sources

- dnd-kit documentation: https://docs.dndkit.com (HIGH confidence — official docs, stable since v6)
- Leaflet documentation: https://leafletjs.com/reference.html (HIGH confidence — official docs)
- TierMaker.com UX patterns: MEDIUM confidence (pattern-based reasoning from well-known app)
- Apple Human Interface Guidelines — touch targets, bottom navigation: HIGH confidence
- WCAG 2.5.5 touch target size (44x44px minimum): HIGH confidence
- Knowledge cutoff: August 2025
