// src/components/restaurants/RestaurantListItem.tsx
import { useAppState } from '@/context/AppContext';
import type { Restaurant } from '@/types';

interface RestaurantListItemProps {
  restaurant: Restaurant;
}

export function RestaurantListItem({ restaurant: r }: RestaurantListItemProps) {
  const { selectedId, selectRestaurant, customRestaurants, removeCustomRestaurant } = useAppState();
  const isSelected = selectedId === r.id;
  const isCustom = customRestaurants.some((c) => c.id === r.id);

  return (
    <li
      className={[
        'group flex items-center gap-3 px-4 py-3 cursor-pointer min-h-[44px] rounded-xl',
        'bg-white/10 backdrop-blur-md border border-white/20 shadow-md',
        'transition-all duration-150',
        isSelected
          ? 'border-l-[3px] border-[#38D9A9] bg-white/20 pl-[13px] shadow-lg'
          : 'border-l-[3px] border-white/20 hover:bg-white/15 hover:shadow-lg',
      ].join(' ')}
      onClick={() => selectRestaurant(r.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') selectRestaurant(r.id);
      }}
      tabIndex={0}
      role="button"
      aria-pressed={isSelected}
    >
      {/* Rating star */}
      <span className="flex-none text-sm">
        <span className="text-[#FFA94D]">★</span>
        <span className="text-white/80 text-sm"> {r.rating}</span>
      </span>
      {/* Name + city stack */}
      <span className="flex-1 min-w-0">
        <span className="block text-base font-semibold leading-tight text-white truncate">{r.name}</span>
        <span className="block text-xs font-normal leading-snug text-white/70">{r.city}</span>
      </span>
      {/* Taxiteller badge */}
      {r.hasTaxitellerMention && (
        <span className="ml-auto flex-none text-xs font-normal px-2 py-0.5 rounded-full bg-[#38D9A9]/20 text-[#38D9A9] border border-[#38D9A9]/40">
          Taxiteller
        </span>
      )}
      {/* Delete button — custom restaurants only, visible on hover */}
      {isCustom && (
        <button
          type="button"
          aria-label={`${r.name} entfernen`}
          onClick={(e) => {
            e.stopPropagation();
            removeCustomRestaurant(r.id);
          }}
          className="flex-none opacity-0 group-hover:opacity-100 focus:opacity-100 ml-1 p-1 rounded-lg text-white/40 hover:text-[#FF6B6B] hover:bg-[#FF6B6B]/10 transition-all duration-150"
        >
          ×
        </button>
      )}
    </li>
  );
}
