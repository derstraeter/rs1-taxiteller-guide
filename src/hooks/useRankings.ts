// src/hooks/useRankings.ts
import { useCallback } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { RESTAURANTS } from '@/data/restaurants';
import type { UserRankings, StoredRankings } from '@/types';

const STORAGE_KEY = 'rs1-taxiteller-rankings';
const SCHEMA_VERSION = 'v1';

function createDefaultRankings(extraIds: string[] = []): UserRankings {
  return {
    S: [],
    A: [],
    B: [],
    C: [],
    D: [],
    E: [],
    F: [],
    unranked: [...RESTAURANTS.map((r) => r.id), ...extraIds],
  };
}

function loadInitialValue(): StoredRankings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { version: SCHEMA_VERSION, rankings: createDefaultRankings() };
    }
    const parsed = JSON.parse(raw) as StoredRankings;
    if (parsed.version !== SCHEMA_VERSION) {
      // Schema mismatch — discard stale data, start fresh
      window.localStorage.removeItem(STORAGE_KEY);
      return { version: SCHEMA_VERSION, rankings: createDefaultRankings() };
    }
    return parsed;
  } catch {
    // Corrupt JSON — clear and start fresh
    window.localStorage.removeItem(STORAGE_KEY);
    return { version: SCHEMA_VERSION, rankings: createDefaultRankings() };
  }
}

export function useRankings(): [UserRankings, (rankings: UserRankings) => void, (extraIds?: string[]) => void] {
  const [stored, setStored] = useLocalStorage<StoredRankings>(
    STORAGE_KEY,
    loadInitialValue(),
  );

  const setRankings = useCallback(
    (rankings: UserRankings) => {
      setStored({ version: SCHEMA_VERSION, rankings });
    },
    [setStored],
  );

  const resetRankings = useCallback((extraIds: string[] = []) => {
    setStored({ version: SCHEMA_VERSION, rankings: createDefaultRankings(extraIds) });
  }, [setStored]);

  return [stored.rankings, setRankings, resetRankings];
}
