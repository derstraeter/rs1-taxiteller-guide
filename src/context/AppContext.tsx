// src/context/AppContext.tsx
import { createContext, useContext, useReducer, useMemo, useCallback, type ReactNode } from 'react';
import { useRankings } from '@/hooks/useRankings';
import { useCustomRestaurants } from '@/hooks/useCustomRestaurants';
import { RESTAURANTS } from '@/data/restaurants';
import type { AppAction, UserRankings, Restaurant } from '@/types';

interface AppContextValue {
  selectedId: string | null;
  rankings: UserRankings;
  selectRestaurant: (id: string | null) => void;
  setRankings: (rankings: UserRankings) => void;
  resetRankings: () => void;
  customRestaurants: Restaurant[];
  addCustomRestaurant: (r: Restaurant) => void;
  removeCustomRestaurant: (id: string) => void;
  allRestaurants: Restaurant[];
}

const AppStateContext = createContext<AppContextValue | null>(null);

function appReducer(state: { selectedId: string | null }, action: AppAction): { selectedId: string | null } {
  switch (action.type) {
    case 'SELECT':
      return { ...state, selectedId: action.id };
    default:
      return state;
  }
}

export function AppContextProvider({ children }: { children: ReactNode }) {
  const [localState, dispatch] = useReducer(appReducer, { selectedId: null });
  const [rankings, setRankings, resetRankingsBase] = useRankings();
  const { customRestaurants, addRestaurant, removeRestaurant } = useCustomRestaurants();

  const allRestaurants = useMemo(
    () => [...RESTAURANTS, ...customRestaurants],
    [customRestaurants],
  );

  const resetWithCustom = useCallback(() => {
    resetRankingsBase(customRestaurants.map((r) => r.id));
  }, [resetRankingsBase, customRestaurants]);

  const addCustomRestaurant = useCallback((r: Restaurant) => {
    addRestaurant(r);
    setRankings({ ...rankings, unranked: [...rankings.unranked, r.id] });
  }, [addRestaurant, rankings, setRankings]);

  const removeCustomRestaurant = useCallback((id: string) => {
    removeRestaurant(id);
    const purge = (ids: string[]) => ids.filter((i) => i !== id);
    setRankings({
      S: purge(rankings.S),
      A: purge(rankings.A),
      B: purge(rankings.B),
      C: purge(rankings.C),
      D: purge(rankings.D),
      E: purge(rankings.E),
      F: purge(rankings.F),
      unranked: purge(rankings.unranked),
    });
  }, [removeRestaurant, rankings, setRankings]);

  const selectRestaurant = (id: string | null) => {
    dispatch({ type: 'SELECT', id });
  };

  const value: AppContextValue = {
    selectedId: localState.selectedId,
    rankings,
    selectRestaurant,
    setRankings,
    resetRankings: resetWithCustom,
    customRestaurants,
    addCustomRestaurant,
    removeCustomRestaurant,
    allRestaurants,
  };

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppContextValue {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within an AppContextProvider');
  }
  return context;
}
