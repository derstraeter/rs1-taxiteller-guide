// src/components/ranking/RestaurantCard.tsx
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAppState } from '@/context/AppContext';

interface RestaurantCardProps {
  id: string;
  isOverlay?: boolean;
  fill?: boolean;
}

export function RestaurantCard({ id, isOverlay, fill }: RestaurantCardProps) {
  const { allRestaurants } = useAppState();
  const restaurant = allRestaurants.find(r => r.id === id);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  if (!restaurant) return null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      tabIndex={0}
      className={[
        `${fill ? 'w-full' : 'w-40 flex-none'} min-h-16 rounded-xl flex flex-col gap-1 p-3`,
        'backdrop-blur-md border shadow-md',
        'cursor-grab active:cursor-grabbing transition-all duration-150',
        isDragging && !isOverlay ? 'opacity-30 bg-white/15 border-white/20' : '',
        isOverlay
          ? 'opacity-95 scale-105 rotate-1 shadow-2xl bg-white/25 border-white/30'
          : 'bg-white/15 border-white/20',
      ].join(' ')}
    >
      <span className="text-sm font-semibold leading-tight text-white break-words">{restaurant.name}</span>
      <span className="text-xs">
        <span className="text-[#FFA94D]">★</span>
        <span className="text-white/70"> {restaurant.rating}</span>
      </span>
      {restaurant.hasTaxitellerMention && (
        <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-[#38D9A9]/20 text-[#38D9A9] border border-[#38D9A9]/40">
          Taxiteller
        </span>
      )}
    </div>
  );
}
