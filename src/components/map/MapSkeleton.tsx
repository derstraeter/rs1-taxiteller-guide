// src/components/map/MapSkeleton.tsx
export function MapSkeleton() {
  return (
    <div className="h-full w-full bg-blue-900/50 flex items-center justify-center">
      <p className="text-white/60 text-sm">Karte wird geladen…</p>
    </div>
  );
}
