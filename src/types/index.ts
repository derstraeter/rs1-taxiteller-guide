// src/types/index.ts

export interface Coordinates {
  lat: number;
  lon: number;
}

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  address: string;
  coordinates: Coordinates;
  rating: number;
  reviewMention: string;
  hasTaxitellerMention: boolean;
}

/** The 7 ranking tiers plus the unranked pool */
export type Tier = 'S' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

/** Per D-01: Arrays of restaurant IDs per tier. All IDs start in unranked (D-02). */
export interface UserRankings {
  S: string[];
  A: string[];
  B: string[];
  C: string[];
  D: string[];
  E: string[];
  F: string[];
  unranked: string[];
}

/** Schema wrapper for LocalStorage persistence (Pitfall 8 prevention). */
export interface StoredRankings {
  version: string;
  rankings: UserRankings;
}

/** Schema wrapper for custom restaurant LocalStorage persistence (per D-09). */
export interface StoredCustomRestaurants {
  version: string;
  restaurants: Restaurant[];
}

/** App-wide state shape used by AppStateContext. */
export interface AppState {
  selectedId: string | null;
  rankings: UserRankings;
}

/** Actions for the useReducer in AppContext. */
export type AppAction =
  | { type: 'SELECT'; id: string | null }
  | { type: 'SET_RANKINGS'; rankings: UserRankings }
  | { type: 'RESET_RANKINGS'; allIds: string[] };
