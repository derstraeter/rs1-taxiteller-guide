// src/components/shell/AppShell.tsx
import { lazy, Suspense, useState } from 'react';
import { TabNav } from './TabNav';
import { MapSkeleton } from '@/components/map/MapSkeleton';
import { RankingView } from '@/components/ranking/RankingView';
import { RestaurantList } from '@/components/restaurants/RestaurantList';

const MapView = lazy(() => import('@/components/map/MapView'));

type Tab = 'karte' | 'ranking';

export function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>('karte');

  return (
    <div className="h-screen w-full bg-[#2e2e2e] overflow-hidden">
      <TabNav activeTab={activeTab} onTabChange={setActiveTab} />
      {/* pt-16 clears the fixed pill nav (top-4 + ~44px height) */}
      <div className="pt-16 h-full">
        <div
          role="tabpanel"
          aria-hidden={activeTab !== 'karte'}
          className={activeTab === 'karte' ? 'flex h-full' : 'hidden'}
        >
          <div className="w-72 flex-none overflow-hidden">
            <RestaurantList />
          </div>
          <div className="flex-1">
            <Suspense fallback={<MapSkeleton />}>
              <MapView isVisible={activeTab === 'karte'} />
            </Suspense>
          </div>
        </div>
        <div
          role="tabpanel"
          aria-hidden={activeTab !== 'ranking'}
          className={activeTab === 'ranking' ? 'block h-full overflow-y-auto' : 'hidden'}
        >
          <RankingView />
        </div>
      </div>
    </div>
  );
}
