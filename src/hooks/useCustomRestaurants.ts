// src/hooks/useCustomRestaurants.ts
import { useCallback } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import type { Restaurant, StoredCustomRestaurants } from '@/types';

const STORAGE_KEY = 'rs1-taxiteller-custom-restaurants';
const SCHEMA_VERSION = 'v1';

function loadInitial(): StoredCustomRestaurants {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { version: SCHEMA_VERSION, restaurants: [] };
    const parsed = JSON.parse(raw) as StoredCustomRestaurants;
    if (parsed.version !== SCHEMA_VERSION) {
      window.localStorage.removeItem(STORAGE_KEY);
      return { version: SCHEMA_VERSION, restaurants: [] };
    }
    return parsed;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return { version: SCHEMA_VERSION, restaurants: [] };
  }
}

export function useCustomRestaurants() {
  const [stored, setStored] = useLocalStorage<StoredCustomRestaurants>(
    STORAGE_KEY,
    loadInitial(),
  );

  const addRestaurant = useCallback((r: Restaurant) => {
    setStored((prev) => ({
      version: SCHEMA_VERSION,
      restaurants: [...prev.restaurants, r],
    }));
  }, [setStored]);

  const removeRestaurant = useCallback((id: string) => {
    setStored((prev) => ({
      version: SCHEMA_VERSION,
      restaurants: prev.restaurants.filter((r) => r.id !== id),
    }));
  }, [setStored]);

  return { customRestaurants: stored.restaurants, addRestaurant, removeRestaurant };
}
