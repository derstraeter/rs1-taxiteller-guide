// src/main.tsx
// --- Leaflet icon fix (MUST be before any component import that uses Leaflet) ---
// Pitfall 1: Vite does not resolve Leaflet's default marker icon paths correctly.
// These static imports produce Vite-hashed URLs that work in both dev and production.
import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

// --- CSS imports (order matters: Leaflet CSS before Tailwind) ---
import 'leaflet/dist/leaflet.css';
import './index.css';
import './styles/glass.css';

// --- React app ---
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
