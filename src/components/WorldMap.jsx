import { memo } from 'react';
import { COASTLINE } from '../data/coastline.js';

const range = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
const STEP = 800 / 12; // 30 degrees
const GRATICULE = [
  ...range(STEP, 800 - STEP, STEP).map(x => `M${x.toFixed(1)} 0V400`),
  ...range(STEP, 400 - STEP, STEP).map(y => `M0 ${y.toFixed(1)}H800`),
].join('');

// The overlay changes every 10 seconds. memo keeps React from touching the land each time.
const BaseMap = memo(function BaseMap() {
  return (
    <g pointerEvents="none">
      <path d={COASTLINE} fill="#263c55" fillRule="evenodd" stroke="#4d7195" strokeWidth="0.8" strokeLinejoin="round" />
      <path d={GRATICULE} fill="none" stroke="#8fb3d9" strokeOpacity="0.08" strokeWidth="0.5" />
      <path d="M0 200H800" fill="none" stroke="#8fb3d9" strokeOpacity="0.25" strokeWidth="0.8" strokeDasharray="4 4" />
    </g>
  );
});

// Equirectangular 800x400 map. Children are SVG elements placed with toX and toY from lib/map.js.
export function WorldMap({ 'aria-label': label, children }) {
  return (
    <div style={{ borderRadius: 4, overflow: 'hidden' }}>
      <svg viewBox="0 0 800 400" role="img" aria-label={label} style={{ background: '#080c12', display: 'block', width: '100%' }}>
        <BaseMap />
        {children}
      </svg>
    </div>
  );
}
