# Requirements: RS1 Taxiteller Guide

**Defined:** 2026-04-14
**Core Value:** Radfahrer auf dem RS1 finden auf einen Blick die besten Taxiteller-Restaurants auf ihrer Route und können sie nach eigenem Geschmack ranken.

## v1 Requirements

### Foundation

- [ ] **FOUND-01**: Projekt ist mit Vite + React 18 + TypeScript scaffoldet
- [ ] **FOUND-02**: Tailwind CSS ist konfiguriert (inkl. `backdrop-filter` Plugin)
- [ ] **FOUND-03**: TypeScript-Typen sind definiert (`Restaurant`, `Tier`, `UserRankings`)
- [ ] **FOUND-04**: Alle 12 Restaurants als statische Datei (`data/restaurants.ts`) mit vollständigen Koordinaten
- [ ] **FOUND-05**: `AppStateContext` mit `useReducer` für `selectedId` und `rankings`
- [ ] **FOUND-06**: `usePersistedRankings`-Hook mit Schema-Version-Feld in LocalStorage
- [ ] **FOUND-07**: Leaflet-Icon-Fix in `main.tsx` (Vite-kompatibel, verhindert unsichtbare Marker)

### Map

- [ ] **MAP-01**: Interaktive Leaflet-Karte mit OpenStreetMap-Tiles
- [ ] **MAP-02**: Alle 12 Restaurants als Marker auf der Karte
- [ ] **MAP-03**: RS1-Route als Polyline (Restaurants nach Längengrad West→Ost sortiert)
- [ ] **MAP-04**: Marker-Popup mit Name, Adresse, Rating, Review-Snippet und Taxiteller-Badge
- [ ] **MAP-05**: Restaurant-Liste (scrollbar, rechts neben Karte auf Desktop)
- [ ] **MAP-06**: Klick auf Listeneintrag → Karte zentriert auf Restaurant und öffnet Popup (`flyTo`)
- [ ] **MAP-07**: `MapController`-Komponente für imperatives `flyTo` via `useMap()` (kein Leaflet-Remount)
- [ ] **MAP-08**: Responsive Layout: Karte 60% / Liste 40% auf Desktop; Karte 50vh / Liste scrollbar auf Mobile

### Ranking

- [ ] **RANK-01**: Tier-Board mit 7 Reihen: S, A, B, C, D, E, F
- [ ] **RANK-02**: Unranked-Pool mit allen nicht-eingeteilten Restaurants
- [ ] **RANK-03**: Drag & Drop: Restaurant aus Pool in Tier ziehen (dnd-kit, `@dnd-kit/sortable`)
- [ ] **RANK-04**: Drag & Drop: Restaurant zwischen Tiers verschieben
- [ ] **RANK-05**: Drag & Drop: Reihenfolge innerhalb eines Tiers ändern
- [ ] **RANK-06**: `DragOverlay`-Ghost während des Ziehens (Sichtbarkeit auf Mobile)
- [ ] **RANK-07**: `TouchSensor` mit `delay: 250ms` + `PointerSensor` mit `distance: 8` (kein Scroll-Konflikt)
- [ ] **RANK-08**: Rankings werden bei jedem Drop in LocalStorage persistiert (`rs1-taxiteller-rankings`)
- [ ] **RANK-09**: Reset-Button: Alle Restaurants zurück in den Pool
- [ ] **RANK-10**: Statisches `TIER_STYLES`-Lookup-Objekt für Tier-Farben (kein Purge in Produktion)

### UX & Shell

- [ ] **UX-01**: Horizontale Tab-Navigation (Karte | Ranking), fixed am oberen Bildschirmrand
- [ ] **UX-02**: Glassmorphism-Design: `backdrop-blur-md`, `bg-white/15`, `border-white/20`, abgerundete Ecken
- [ ] **UX-03**: Tier-Farben korrekt dargestellt: S=coral, A=orange, B=gelb, C=hellgrün, D=grün, E=türkis, F=cyan
- [ ] **UX-04**: `invalidateSize()` + `requestAnimationFrame` beim Wechsel zum Karten-Tab (verhindert graue Karte)
- [ ] **UX-05**: Mobile-first Responsive Design (Breakpoints: 640px, 768px, 1024px)
- [ ] **UX-06**: Touch-optimiertes Drag & Drop (keine Scroll-Konflikte, 250ms Delay)
- [ ] **UX-07**: Taxiteller-Badge auf Restaurant-Karten (wenn `hasTaxitellerMention: true`)
- [ ] **UX-08**: Vercel/Netlify-kompatible statische Build-Ausgabe (`vite build`)

## v2 Requirements

### Erweiterungen (Post-MVP)

- **EXT-01**: Marker-Farbe auf der Karte spiegelt Tier-Ranking wider (komplexe Leaflet-Integration)
- **EXT-02**: Keyboard-Navigation für Drag & Drop (ARIA-Announcements)
- **EXT-03**: Hover-Tooltip auf Karten-Marker zeigt Tier-Status
- **EXT-04**: Restaurant-Daten im UI editierbar (neues Restaurant hinzufügen)
- **EXT-05**: Share-URL mit serialisiertem Ranking-State

## Out of Scope

| Feature | Grund |
|---------|-------|
| Backend / Datenbank | LocalStorage reicht für personal use |
| User-Accounts / Auth | Einzelperson-App |
| Mapbox | Kein API-Key, Leaflet ist ausreichend |
| Suche / Filter | 12 Restaurants — kein Skalierungsproblem |
| Marker-Clustering | 12 Marker brauchen kein Clustering |
| Dark Mode Toggle | Glassmorphism ist bereits dunkel genug |
| PWA / Offline | Hobby-Projekt, kein Service Worker nötig |
| Export / Import | LocalStorage reicht |
| Mehrsprachigkeit | Nur Deutsch |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUND-01 | Phase 1 | Pending |
| FOUND-02 | Phase 1 | Pending |
| FOUND-03 | Phase 1 | Pending |
| FOUND-04 | Phase 1 | Pending |
| FOUND-05 | Phase 1 | Pending |
| FOUND-06 | Phase 1 | Pending |
| FOUND-07 | Phase 1 | Pending |
| MAP-01 | Phase 2 | Pending |
| MAP-02 | Phase 2 | Pending |
| MAP-03 | Phase 2 | Pending |
| MAP-04 | Phase 2 | Pending |
| MAP-05 | Phase 2 | Pending |
| MAP-06 | Phase 2 | Pending |
| MAP-07 | Phase 2 | Pending |
| MAP-08 | Phase 2 | Pending |
| RANK-01 | Phase 3 | Pending |
| RANK-02 | Phase 3 | Pending |
| RANK-03 | Phase 3 | Pending |
| RANK-04 | Phase 3 | Pending |
| RANK-05 | Phase 3 | Pending |
| RANK-06 | Phase 3 | Pending |
| RANK-07 | Phase 3 | Pending |
| RANK-08 | Phase 3 | Pending |
| RANK-09 | Phase 3 | Pending |
| RANK-10 | Phase 3 | Pending |
| UX-01 | Phase 4 | Pending |
| UX-02 | Phase 4 | Pending |
| UX-03 | Phase 4 | Pending |
| UX-04 | Phase 4 | Pending |
| UX-05 | Phase 4 | Pending |
| UX-06 | Phase 4 | Pending |
| UX-07 | Phase 4 | Pending |
| UX-08 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 35 total
- Mapped to phases: 35
- Unmapped: 0 ✓

---
*Requirements defined: 2026-04-14*
*Last updated: 2026-04-14 after initial definition*
