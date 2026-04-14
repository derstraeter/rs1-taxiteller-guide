# Phase 1: Foundation - Context

**Gathered:** 2026-04-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 1 liefert alle gemeinsamen Bausteine, auf die Map- und Ranking-Phase direkt aufbauen können:
- Vite + React 18 + TypeScript + Tailwind CSS Scaffold
- Vollständige src/-Ordnerstruktur
- TypeScript-Typen (`Restaurant`, `Tier`, `UserRankings`)
- Alle 12 Restaurant-Einträge in `data/restaurants.ts`
- `AppStateContext` + `useReducer` für geteilten State
- `usePersistedRankings`-Hook mit LocalStorage + Schema-Version
- Leaflet-Icon-Fix in `main.tsx` (Prerequisite für Phase 2)
- `styles/glass.css` mit Custom Glass-Klassen

Keine Komponenten außer einem Placeholder `<App />`. Keine Karte, kein DnD.

</domain>

<decisions>
## Implementation Decisions

### Rankings-Datenmodell
- **D-01:** `UserRankings` verwendet **Arrays pro Tier** — `{ S: string[], A: string[], B: string[], C: string[], D: string[], E: string[], F: string[], unranked: string[] }` — wie im ursprünglichen Interface spezifiziert.
- **D-02:** Alle Restaurant-IDs starten in `unranked`. Reset-Operation verschiebt alle IDs zurück in `unranked`.
- **D-03:** Der `onDragEnd`-Handler in Phase 3 muss expliziten **Duplikat-Schutz** implementieren: Restaurant-ID muss aus dem Quell-Array entfernt werden, bevor sie dem Ziel-Array hinzugefügt wird.
- **D-04:** `tieredItems` (welche Restaurants in welchem Tier) wird **nicht als State gespeichert** — wird bei jeder Render-Zeit aus `rankings + restaurants[]` abgeleitet.

### Tailwind Glass-Styling
- **D-05:** Glass-Effekte werden als **Custom CSS-Klassen** in `src/styles/glass.css` definiert (mit `@apply`-Direktiven), nicht inline als Utilities.
- **D-06:** Mindestklassen: `.glass-card` (für Restaurant-Karten), `.glass-nav` (für Tab-Navigation). Weitere können in späteren Phasen ergänzt werden.
- **D-07:** Die Datei `styles/glass.css` wird in `main.tsx` importiert (global).

### Ordnerstruktur
- **D-08:** Phase 1 legt die **vollständige Ordnerstruktur** sofort an, wie im Projekt-Prompt spezifiziert — auch leere Komponentenordner werden erstellt.
- **D-09:** Finale Struktur:
  ```
  src/
  ├── components/
  │   ├── layout/       ← TabNav.tsx, GlassCard.tsx (Phase 4)
  │   ├── map/          ← MapView, Marker, Polyline (Phase 2)
  │   ├── ranking/      ← TierList, TierRow, DraggableRestaurant (Phase 3)
  │   └── restaurants/  ← RestaurantList, RestaurantCard (Phase 2)
  ├── data/
  │   └── restaurants.ts
  ├── hooks/
  │   ├── useLocalStorage.ts
  │   └── useRankings.ts
  ├── types/
  │   └── index.ts
  ├── styles/
  │   └── glass.css
  ├── context/
  │   └── AppContext.tsx
  ├── App.tsx
  └── main.tsx
  ```

### Claude's Discretion
- TypeScript `tsconfig.json` strict-mode Konfiguration (empfohlen: `strict: true`)
- Vite `vite.config.ts` Path-Alias Setup (empfohlen: `@/` → `src/`)
- Schema-Version-Wert für LocalStorage (empfohlen: `"v1"`)
- Placeholder-Inhalt von `App.tsx` (nur Navigation-Gerüst, keine echten Komponenten)

</decisions>

<specifics>
## Specific Ideas

- **Tier-Farben** aus dem Original-Prompt sind festgelegt:
  ```
  S: #FF6B6B  A: #FFA94D  B: #FFE066
  C: #8CE99A  D: #69DB7C  E: #38D9A9  F: #66D9E8
  ```
  Diese sollen als CSS-Custom-Properties oder Tailwind-Extend-Colors definiert werden (Claude's Discretion wo genau, aber sie müssen in Phase 3 als statisches `TIER_STYLES`-Objekt verfügbar sein).

- **Restaurant-Daten** sind vollständig im Projekt-Prompt spezifiziert (12 Einträge mit ID, Name, City, Address, Coordinates, Rating, ReviewMention, hasTaxitellerMention).

- **LocalStorage-Key:** `rs1-taxiteller-rankings` (fest, nicht konfigurierbar).

- **Leaflet-Icon-Fix** muss in `main.tsx` erfolgen (vor dem App-Mount) mit Vite-kompatiblen Asset-Imports.

</specifics>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Scope & Requirements
- `.planning/PROJECT.md` — Projektziele, Constraints, Key Decisions
- `.planning/REQUIREMENTS.md` — FOUND-01 bis FOUND-07 (Phase 1 Requirements)

### Research Findings
- `.planning/research/SUMMARY.md` — Synthesized findings (Stack, Architecture, Pitfalls)
- `.planning/research/STACK.md` — Exact library recommendations + Vite/Leaflet icon fix details
- `.planning/research/ARCHITECTURE.md` — Component tree, state management, build order
- `.planning/research/PITFALLS.md` — Top pitfalls (esp. Pitfall 1: Leaflet icon, Pitfall 3: Tailwind purge)

### Roadmap
- `.planning/ROADMAP.md` — Phase 1 success criteria + dependency auf spätere Phasen

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Keine existierenden Komponenten — Greenfield-Projekt.

### Established Patterns
- Keine — Phase 1 etabliert die Patterns für alle späteren Phasen.

### Integration Points
- `AppStateContext` (dieses Phase) → wird von `MapView` (Phase 2) und `RankingView` (Phase 3) konsumiert
- `usePersistedRankings` (diese Phase) → wird direkt in `AppContext.tsx` genutzt
- `restaurants.ts` (diese Phase) → statische Datei, wird nie mutiert

</code_context>

<deferred>
## Deferred Ideas

- Ranked marker color sync (Karten-Marker-Farbe spiegelt Tier wider) → v2 Requirements (EXT-01)
- Keyboard-Navigation für DnD → v2 Requirements (EXT-02)

</deferred>

---
*Phase: 01-foundation*
*Context gathered: 2026-04-14 via discuss-phase*
