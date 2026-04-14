// tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Tier colors — exact values from CONTEXT.md specifics section
        // These are used as complete class names in TIER_STYLES (Phase 3)
        // to prevent Tailwind purge (Pitfall 14).
        tier: {
          S: '#FF6B6B',
          A: '#FFA94D',
          B: '#FFE066',
          C: '#8CE99A',
          D: '#69DB7C',
          E: '#38D9A9',
          F: '#66D9E8',
        },
      },
    },
  },
  plugins: [],
};

export default config;
