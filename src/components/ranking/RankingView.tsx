// src/components/ranking/RankingView.tsx
import { useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { useAppState } from '@/context/AppContext';
import { TIERS } from '@/data/restaurants';
import { TierRow } from './TierRow';
import { UnrankedPool } from './UnrankedPool';
import { RestaurantCard } from './RestaurantCard';

export function RankingView() {
  const { resetRankings } = useAppState();
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleDragEnd(_event: DragEndEvent) {
    // Cross-container drag logic implemented in Plan 02
    setActiveId(null);
  }

  function handleDragCancel() {
    setActiveId(null);
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 flex flex-col gap-4">
        {/* Header bar */}
        <div className="flex items-center justify-between px-4 py-3 glass-card">
          <h1 className="text-xl font-semibold leading-tight text-white">Ranking</h1>
          <button
            type="button"
            aria-label="Alle Restaurants zurücksetzen"
            onClick={resetRankings}
            className="px-3 py-1.5 rounded-lg text-sm font-normal bg-[#FF6B6B]/20 text-[#FF6B6B] border border-[#FF6B6B]/40 hover:bg-[#FF6B6B]/30 transition-colors duration-150"
          >
            Zurücksetzen
          </button>
        </div>

        {/* DnD Board */}
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="flex flex-col gap-3">
            {TIERS.map(tier => (
              <TierRow key={tier} tier={tier} />
            ))}
          </div>

          <UnrankedPool />

          <DragOverlay dropAnimation={null}>
            {activeId ? <RestaurantCard id={activeId} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
