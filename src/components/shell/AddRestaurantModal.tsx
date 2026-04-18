// src/components/shell/AddRestaurantModal.tsx
import { useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Restaurant } from '@/types';

interface AddRestaurantModalProps {
  onAdd: (restaurant: Restaurant) => void;
  onClose: () => void;
}

function generateId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[äöüß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }[c] ?? c))
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${slug}-${Date.now()}`;
}

async function geocodeAddress(address: string): Promise<{ lat: number; lon: number; city: string } | null> {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', address);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '1');
  url.searchParams.set('addressdetails', '1');

  const res = await fetch(url.toString(), {
    headers: { 'User-Agent': 'RS1-Taxiteller-Guide/1.0 (hobby project)' },
  });
  if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`);
  const results = await res.json() as Array<{
    lat: string;
    lon: string;
    address?: { city?: string; town?: string; village?: string };
  }>;
  if (results.length === 0) return null;
  const addr = results[0].address;
  return {
    lat: parseFloat(results[0].lat),
    lon: parseFloat(results[0].lon),
    city: addr?.city ?? addr?.town ?? addr?.village ?? '',
  };
}

export function AddRestaurantModal({ onAdd, onClose }: AddRestaurantModalProps) {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showManualCoords, setShowManualCoords] = useState(false);
  const [manualLat, setManualLat] = useState('');
  const [manualLon, setManualLon] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, input, [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (showManualCoords && manualLat && manualLon) {
      const restaurant: Restaurant = {
        id: generateId(name),
        name: name.trim(),
        city: '',
        address: address.trim(),
        coordinates: { lat: parseFloat(manualLat), lon: parseFloat(manualLon) },
        rating: 0,
        hasTaxitellerMention: false,
        reviewMention: '',
      };
      onAdd(restaurant);
      setLoading(false);
      return;
    }

    try {
      const result = await geocodeAddress(address);
      if (result !== null) {
        const restaurant: Restaurant = {
          id: generateId(name),
          name: name.trim(),
          city: result.city,
          address: address.trim(),
          coordinates: { lat: result.lat, lon: result.lon },
          rating: 0,
          hasTaxitellerMention: false,
          reviewMention: '',
        };
        onAdd(restaurant);
      } else {
        setShowManualCoords(true);
        setError('');
      }
    } catch {
      setError('Geocoding fehlgeschlagen. Bitte erneut versuchen oder Koordinaten manuell eingeben.');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 id="modal-title" className="text-base font-semibold text-white">
            Restaurant hinzufügen
          </h2>
          <button
            type="button"
            aria-label="Modal schließen"
            onClick={onClose}
            className="text-white/50 hover:text-white text-xl leading-none p-1"
          >
            ×
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-4">
          {/* Name field */}
          <div>
            <label className="text-xs font-normal text-white/70 mb-1 block">Name</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="z.B. Gasthaus Zum Adler"
              disabled={loading}
              className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/40 transition-colors"
            />
          </div>

          {/* Address field */}
          <div>
            <label className="text-xs font-normal text-white/70 mb-1 block">Adresse</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Römerstraße 408, 47441 Moers"
              disabled={loading}
              className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/40 transition-colors"
            />
            <p className="text-xs text-white/50 mt-1">Straße + Hausnummer + PLZ Ort</p>
          </div>

          {/* Manual coordinates (revealed only when geocoding returns no result) */}
          {showManualCoords && (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-white/70">
                Keine Koordinaten gefunden. Bitte Koordinaten manuell eingeben.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-white/70 mb-1 block">Breitengrad</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                    disabled={loading}
                    className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/40 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/70 mb-1 block">Längengrad</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={manualLon}
                    onChange={(e) => setManualLon(e.target.value)}
                    disabled={loading}
                    className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/40 transition-colors"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Error banner */}
          {error && (
            <p className="text-xs text-[#FF6B6B] bg-[#FF6B6B]/10 border border-[#FF6B6B]/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={!name.trim() || !address.trim() || loading}
            aria-busy={loading}
            className="w-full py-3 rounded-xl text-sm font-semibold bg-white/20 text-white border border-white/20 hover:bg-white/30 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                Wird gesucht…
              </>
            ) : (
              'Restaurant hinzufügen'
            )}
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
}
