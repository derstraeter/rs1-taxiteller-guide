// src/context/AppContext.tsx
import { createContext, useContext, useReducer, type ReactNode } from 'react';
import { useRankings } from '@/hooks/useRankings';
import type { AppAction, UserRankings } from '@/types';

interface AppContextValue {
  selectedId: string | null;
  rankings: UserRankings;
  selectRestaurant: (id: string | null) => void;
  setRankings: (rankings: UserRankings) => void;
  resetRankings: () => void;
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
  const [rankings, setRankings, resetRankings] = useRankings();

  const selectRestaurant = (id: string | null) => {
    dispatch({ type: 'SELECT', id });
  };

  const value: AppContextValue = {
    selectedId: localState.selectedId,
    rankings,
    selectRestaurant,
    setRankings,
    resetRankings,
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
