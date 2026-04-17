// src/components/map/MapController.tsx
import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { useAppState } from '@/context/AppContext';
import { RESTAURANTS } from '@/data/restaurants';
import type L from 'leaflet';

interface MapControllerProps {
  markerRefs: React.MutableRefObject<Map<string, L.Marker>>;
  isVisible?: boolean;
}

export function MapController({ markerRefs, isVisible }: MapControllerProps) {
  const map = useMap();
  const { selectedId } = useAppState();
  const prevIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!selectedId || selectedId === prevIdRef.current) return;
    prevIdRef.current = selectedId;

    const restaurant = RESTAURANTS.find(r => r.id === selectedId);
    if (!restaurant) return;

    map.flyTo([restaurant.coordinates.lat, restaurant.coordinates.lon], 14);

    map.once('moveend', () => {
      const marker = markerRefs.current.get(selectedId);
      marker?.openPopup();
    });
  }, [selectedId, map, markerRefs]);

  // UX-04: invalidateSize when map becomes visible after tab switch
  useEffect(() => {
    if (!isVisible) return;
    const rafId = requestAnimationFrame(() => {
      map.invalidateSize();
    });
    return () => cancelAnimationFrame(rafId);
  }, [isVisible, map]);

  return null;
}
