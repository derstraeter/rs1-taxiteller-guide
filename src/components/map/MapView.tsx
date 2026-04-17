// src/components/map/MapView.tsx
import { useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { RESTAURANTS } from '@/data/restaurants';
import { MapController } from './MapController';
import { useAppState } from '@/context/AppContext';

// Module-level constants — prevents MapContainer immutability pitfall (RESEARCH Pitfall 6)
const MAP_CENTER: [number, number] = [51.54, 7.23];
const MAP_ZOOM = 10;

interface MapViewProps {
  isVisible?: boolean;
}

export default function MapView({ isVisible }: MapViewProps) {
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());
  const { selectRestaurant } = useAppState();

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
      {RESTAURANTS.map(r => (
        <Marker
          key={r.id}
          position={[r.coordinates.lat, r.coordinates.lon]}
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
      ))}
      <MapController markerRefs={markerRefs} isVisible={isVisible} />
    </MapContainer>
  );
}
