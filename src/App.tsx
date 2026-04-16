// src/App.tsx
// Phase 3 temporary wiring: renders RankingView as sole content.
// Phase 4 will restore MapView + RestaurantList with tab navigation (UX-01).
// Previous App.tsx content preserved in git history.
import { AppContextProvider } from '@/context/AppContext';
import { RankingView } from '@/components/ranking/RankingView';

function App() {
  return (
    <AppContextProvider>
      <RankingView />
    </AppContextProvider>
  );
}

export default App;
