// src/components/restaurants/RestaurantList.tsx
import { RestaurantListItem } from './RestaurantListItem';
import { useAppState } from '@/context/AppContext';

export function RestaurantList() {
  const { allRestaurants } = useAppState();

  return (
    <div className="glass-card h-full flex flex-col p-0 rounded-none lg:rounded-xl">
      {/* Panel header */}
      <div className="px-6 py-4 border-b border-white/20 flex-none">
        <h2 className="text-xl font-semibold leading-tight text-white">Restaurants</h2>
      </div>
      {/* Scrollable list body */}
      <ul className="overflow-y-auto flex-1 flex flex-col gap-2 p-3">
        {allRestaurants.map(r => (
          <RestaurantListItem key={r.id} restaurant={r} />
        ))}
      </ul>
    </div>
  );
}
