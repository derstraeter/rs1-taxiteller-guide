// src/App.tsx
import React, { Suspense, lazy } from 'react';
import { AppContextProvider } from '@/context/AppContext';
import { MapSkeleton } from '@/components/map/MapSkeleton';
import { RestaurantList } from '@/components/restaurants/RestaurantList';

const MapView = lazy(() => import('@/components/map/MapView'));

function App() {
  return (
    <AppContextProvider>
      <div className="flex flex-col lg:flex-row h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
        {/* Map column: 50vh on mobile, 60% width on desktop */}
        <div className="h-[50vh] lg:h-full w-full lg:w-[60%] relative flex-none">
          <Suspense fallback={<MapSkeleton />}>
            <MapView />
          </Suspense>
        </div>
        {/* Sidebar column: scrollable, fills remaining space */}
        <div className="flex-1 lg:w-[40%] h-full flex flex-col overflow-hidden bg-[#2e2e2e]">
          <RestaurantList />
        </div>
      </div>
    </AppContextProvider>
  );
}

export default App;
