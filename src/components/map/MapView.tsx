// src/components/map/MapView.tsx
import { useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { RESTAURANTS } from '@/data/restaurants';
import { TIER_STYLES } from '@/constants/tierStyles';
import { MapController } from './MapController';
import { useAppState } from '@/context/AppContext';
import type { Tier, UserRankings } from '@/types';

// Module-level constants — prevents MapContainer immutability pitfall (RESEARCH Pitfall 6)
const MAP_CENTER: [number, number] = [51.54, 7.23];
const MAP_ZOOM = 10;

function getTierForRestaurant(id: string, rankings: UserRankings): Tier | null {
  const tiers: Tier[] = ['S', 'A', 'B', 'C', 'D', 'E', 'F'];
  for (const tier of tiers) {
    if (rankings[tier].includes(id)) return tier;
  }
  return null;
}

function createMarkerIcon(tier: Tier | null): L.DivIcon {
  const color = tier ? TIER_STYLES[tier].label : '#6b7280';
  return L.divIcon({
    className: '',
    html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.5)"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

interface MapViewProps {
  isVisible?: boolean;
}

export default function MapView({ isVisible }: MapViewProps) {
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());
  const { selectRestaurant, rankings } = useAppState();

  return (
    <MapContainer
      center={MAP_CENTER}
      zoom={MAP_ZOOM}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {RESTAURANTS.map(r => {
        const tier = getTierForRestaurant(r.id, rankings);
        return (
        <Marker
          key={r.id}
          position={[r.coordinates.lat, r.coordinates.lon]}
          icon={createMarkerIcon(tier)}
          ref={(marker) => {
            if (marker) markerRefs.current.set(r.id, marker);
            else markerRefs.current.delete(r.id);
          }}
          eventHandlers={{ click: () => selectRestaurant(r.id) }}
        >
          <Popup minWidth={220} maxWidth={280}>
            <div>
              <h3 className="text-base font-semibold leading-tight text-gray-900">{r.name}</h3>
              <p className="text-sm font-normal text-gray-600">{r.city} · {r.address}</p>
              <p>
                <span className="text-[#FFA94D]">★</span>
                <span className="text-gray-700 text-sm"> {r.rating}</span>
              </p>
              <p className="text-sm text-gray-500 italic" style={{
                overflow: 'hidden',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
              }}>{r.reviewMention}</p>
              {r.hasTaxitellerMention && (
                <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-[#38D9A9]/20 text-[#38D9A9] border border-[#38D9A9]/40">
                  Taxiteller
                </span>
              )}
            </div>
          </Popup>
        </Marker>
        );
      })}
      <MapController markerRefs={markerRefs} isVisible={isVisible} />
    </MapContainer>
  );
}
