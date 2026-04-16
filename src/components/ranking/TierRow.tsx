// src/components/ranking/TierRow.tsx
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { useAppState } from '@/context/AppContext';
import { TIER_STYLES } from '@/constants/tierStyles';
import { RestaurantCard } from './RestaurantCard';

export function TierRow({ tier }: { tier: string }) {
  const { rankings } = useAppState();
  const items = rankings[tier as keyof typeof rankings] as string[];
  const { setNodeRef } = useDroppable({ id: tier });

  return (
    <div
      role="region"
      aria-label={`Tier ${tier}`}
      className="flex items-stretch min-h-[72px] rounded-xl overflow-hidden border border-white/20"
    >
      {/* Tier label band — 56px wide, tier background color */}
      <div className={`flex-none w-14 self-stretch flex items-center justify-center text-base font-semibold text-white ${TIER_STYLES[tier].bg}`}>
        {tier}
      </div>
      {/* Card drop area */}
      <SortableContext items={items} strategy={rectSortingStrategy} id={tier}>
        <div ref={setNodeRef} className="flex-1 flex flex-row flex-wrap gap-2 p-2 min-h-[72px] bg-white/10 transition-colors duration-150">
          {items.length === 0
            ? <div className="border-2 border-dashed border-white/20 rounded-lg flex-1 min-h-[56px]" />
            : items.map(id => <RestaurantCard key={id} id={id} />)
          }
        </div>
      </SortableContext>
    </div>
  );
}
