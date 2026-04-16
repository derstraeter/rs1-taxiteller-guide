# RS1 Taxiteller Guide

## What This Is

Eine Single-Page Web-App für Radfahrer auf dem Radschnellweg RS1 im Ruhrgebiet, die die besten Taxiteller-Restaurants entlang der Route zeigt. Die App kombiniert eine interaktive Karte mit RS1-Routendarstellung und ein persönliches Tier-Ranking im TierMaker-Stil — für alle, die beim Radeln gut essen wollen.

## Core Value

Radfahrer auf dem RS1 finden auf einen Blick die besten Taxiteller-Restaurants auf ihrer Route und können sie nach eigenem Geschmack ranken.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Interaktive Karte mit allen 12 Restaurants als Marker
- [ ] RS1-Route als Polyline (West→Ost, nach Längengrad sortiert)
- [ ] Restaurant-Popup auf Karte (Name, Rating, Adresse, Review-Snippet)
- [ ] Synchronisierte Liste: Klick in Liste zentriert Karte auf Restaurant
- [ ] Tier-Ranking (S–F) mit Drag & Drop im TierMaker-Stil
- [ ] LocalStorage-Persistenz für Tier-Rankings (`rs1-taxiteller-rankings`)
- [ ] Reset-Button: Alle Restaurants zurück in den Pool
- [ ] Apple Liquid Glass Design (Glasmorphism, Backdrop-Blur, semi-transparent)
- [ ] Responsive Layout (Mobile-first, Desktop-Split 60/40)
- [ ] Tab-Navigation (Karte | Ranking)
- [ ] Badge für explizite Taxiteller-Erwähnungen in Reviews

### Out of Scope

- Backend / Datenbank — LocalStorage reicht für personal use
- User-Accounts / Authentifizierung — Einzelperson-App
- Mapbox — Leaflet gewählt (kein API-Key nötig)
- Restaurant-Datenpflege im UI — statische Datei reicht für jetzt
- Mehrsprachigkeit — nur Deutsch

## Context

- **RS1** ist Deutschlands längster Radschnellweg (ca. 101 km), verbindet Duisburg mit Hamm durch das Ruhrgebiet
- **Taxiteller** ist ein regionaler Begriff für großzügige Teller-Gerichte, oft griechische Imbisse
- 12 Restaurants von Moers (West) bis Hamm (Ost) entlang der Route
- Persönliches Hobby-Projekt, kein öffentliches Release geplant
- Deployment auf Vercel oder Netlify (statisches SPA)

## Constraints

- **Tech Stack**: React 18 + TypeScript + Tailwind CSS + Vite — wie vorgegeben
- **Karte**: Leaflet mit OpenStreetMap-Tiles — kein API-Key
- **Persistenz**: LocalStorage only — kein Backend
- **Deployment**: Vercel/Netlify-kompatibel (statische Build-Ausgabe)
- **Performance**: Karte lazy-laden, Resize-Events debounced

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Leaflet statt Mapbox | Kein API-Key nötig, kostenlos, OSM-Tiles | — Pending |
| LocalStorage statt Backend | Persönliches Projekt, keine Infrastruktur benötigt | — Pending |
| Vite als Build-Tool | Schnelles HMR, TypeScript out-of-the-box | — Pending |
| dnd-kit für Drag & Drop | Modernes, zugängliches DnD für React | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-16 — Phase 3 complete: ranking feature fully implemented*
