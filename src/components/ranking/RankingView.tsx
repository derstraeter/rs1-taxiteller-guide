// src/components/ranking/RankingView.tsx
import { useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useAppState } from '@/context/AppContext';
import type { UserRankings } from '@/types';
import { TIERS } from '@/data/restaurants';
import { TierRow } from './TierRow';
import { UnrankedPool } from './UnrankedPool';
import { RestaurantCard } from './RestaurantCard';

function resolveContainer(overId: string, rankings: UserRankings): string {
  const allContainerIds = ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'unranked'];
  if (allContainerIds.includes(overId)) return overId;
  for (const key of allContainerIds) {
    if ((rankings[key as keyof UserRankings] as string[]).includes(overId)) {
      return key;
    }
  }
  return 'unranked';
}

export function RankingView() {
  const { rankings, setRankings, resetRankings } = useAppState();
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) {
      setActiveId(null);
      return;
    }

    const draggedId = active.id as string;
    const overId = over.id as string;
    const sourceContainer = active.data.current?.sortable.containerId as string;
    const destContainer = resolveContainer(overId, rankings);

    if (sourceContainer === destContainer) {
      // Reorder within same container (RANK-05)
      const items = rankings[sourceContainer as keyof UserRankings] as string[];
      const oldIndex = items.indexOf(draggedId);
      const newIndex = items.indexOf(overId);
      if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
        setRankings({
          ...rankings,
          [sourceContainer]: arrayMove(items, oldIndex, newIndex),
        });
      }
    } else {
      // Cross-container move (RANK-03, RANK-04)
      const sourceItems = (rankings[sourceContainer as keyof UserRankings] as string[]).filter(
        id => id !== draggedId
      );
      const destItems = [...(rankings[destContainer as keyof UserRankings] as string[])];
      const insertIndex = destItems.indexOf(overId);
      if (insertIndex === -1) {
        destItems.push(draggedId);
      } else {
        destItems.splice(insertIndex, 0, draggedId);
      }
      setRankings({
        ...rankings,
        [sourceContainer]: sourceItems,
        [destContainer]: destItems,
      });
    }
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
