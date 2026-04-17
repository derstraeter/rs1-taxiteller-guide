// src/components/shell/AppShell.tsx
import { lazy, Suspense, useState } from 'react';
import { TabNav } from './TabNav';
import { MapSkeleton } from '@/components/map/MapSkeleton';
import { RankingView } from '@/components/ranking/RankingView';

const MapView = lazy(() => import('@/components/map/MapView'));

type Tab = 'karte' | 'ranking';

export function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>('karte');

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
      <TabNav activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="pt-12">
        <div
          role="tabpanel"
          aria-hidden={activeTab !== 'karte'}
          className={activeTab === 'karte' ? 'block h-[calc(100vh-3rem)]' : 'hidden'}
        >
          <Suspense fallback={<MapSkeleton />}>
            <MapView isVisible={activeTab === 'karte'} />
          </Suspense>
        </div>
        <div
          role="tabpanel"
          aria-hidden={activeTab !== 'ranking'}
          className={activeTab === 'ranking' ? 'block' : 'hidden'}
        >
          <RankingView />
        </div>
      </div>
    </div>
  );
}
