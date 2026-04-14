// src/main.tsx
// NOTE: Leaflet CSS import and icon fix are added in plan 01-02 Task 3.
// Do not add any Leaflet imports here yet.
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
