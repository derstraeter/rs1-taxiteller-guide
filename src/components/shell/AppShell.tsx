// src/components/shell/AppShell.tsx
import { lazy, Suspense, useState, useCallback } from 'react';
import { TabNav } from './TabNav';
import { MapSkeleton } from '@/components/map/MapSkeleton';
import { RankingView } from '@/components/ranking/RankingView';
import { RestaurantList } from '@/components/restaurants/RestaurantList';
import { AddRestaurantModal } from './AddRestaurantModal';
import { useAppState } from '@/context/AppContext';
import type { Restaurant } from '@/types';

const MapView = lazy(() => import('@/components/map/MapView'));

type Tab = 'karte' | 'ranking';

export function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>('karte');
  const [showModal, setShowModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { addCustomRestaurant } = useAppState();

  const handleAdd = useCallback((restaurant: Restaurant) => {
    addCustomRestaurant(restaurant);
    setShowModal(false);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  }, [addCustomRestaurant]);

  return (
    <div className="h-screen w-full bg-[#2e2e2e] overflow-hidden">
      <TabNav activeTab={activeTab} onTabChange={setActiveTab} onAddRestaurant={() => setShowModal(true)} />
      <div className="h-[calc(100vh-4rem)] mt-16">
        <div
          role="tabpanel"
          aria-hidden={activeTab !== 'karte'}
          className={activeTab === 'karte' ? 'flex h-full relative' : 'hidden'}
        >
          {/* Collapsible sidebar */}
          <div
            className={[
              'flex-none overflow-hidden transition-all duration-300 ease-in-out',
              sidebarOpen ? 'w-72' : 'w-0',
            ].join(' ')}
          >
            <div className="w-72 h-full">
              <RestaurantList />
            </div>
          </div>
          {/* Toggle button */}
          <button
            onClick={() => setSidebarOpen(o => !o)}
            aria-label={sidebarOpen ? 'Liste ausblenden' : 'Liste einblenden'}
            className={[
              'absolute top-2 z-[1000] flex items-center justify-center',
              'w-6 h-10 rounded-r-lg bg-white/15 backdrop-blur-md border border-l-0 border-white/20',
              'text-white/70 hover:text-white hover:bg-white/25 transition-all duration-300',
              sidebarOpen ? 'left-72' : 'left-0',
            ].join(' ')}
          >
            {sidebarOpen ? '‹' : '›'}
          </button>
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
      {showModal && (
        <AddRestaurantModal
          onAdd={handleAdd}
          onClose={() => setShowModal(false)}
        />
      )}
      {showToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-2 text-sm text-white shadow-lg">
          Restaurant hinzugefügt.
        </div>
      )}
    </div>
  );
}
