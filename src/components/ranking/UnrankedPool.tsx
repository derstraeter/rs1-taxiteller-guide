// src/components/ranking/UnrankedPool.tsx
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { useAppState } from '@/context/AppContext';
import { RestaurantCard } from './RestaurantCard';

export function UnrankedPool() {
  const { rankings } = useAppState();
  const { setNodeRef } = useDroppable({ id: 'unranked' });

  return (
    <div
      className="glass-card p-4 flex flex-col gap-3"
      role="region"
      aria-label="Unbewertete Restaurants"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-normal text-white/70">Unbewertet</span>
        <span className="text-xs text-white/50">{rankings.unranked.length} Restaurants</span>
      </div>
      <SortableContext items={rankings.unranked} strategy={rectSortingStrategy} id="unranked">
        {rankings.unranked.length === 0
          ? <p ref={setNodeRef} className="text-sm text-white/50 italic py-4 text-center">Alle Restaurants wurden bewertet.</p>
          : <div ref={setNodeRef} className="flex flex-row flex-wrap gap-2">
              {rankings.unranked.map(id => <RestaurantCard key={id} id={id} />)}
            </div>
        }
      </SortableContext>
    </div>
  );
}
