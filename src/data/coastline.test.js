import { describe, expect, it } from 'vitest';
import { toX, toY } from '../lib/map.js';
import { COASTLINE } from './coastline.js';

const rings = COASTLINE.split('M').slice(1).map(part => {
  const [start, steps] = part.replace('z', '').split('l').map(s => s.match(/-?[\d.]+/g).map(Number));
  let [x, y] = start;
  const points = [[x, y]];
  for (let i = 0; i < steps.length; i += 2) points.push([x += steps[i], y += steps[i + 1]]);
  return points;
});

// Even-odd rule, the same one the map is filled with.
const isLand = (lon, lat) => {
  const x = toX(lon), y = toY(lat);
  let inside = false;
  for (const ring of rings) ring.forEach(([bx, by], i) => {
    const [ax, ay] = ring.at(i - 1);
    if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) inside = !inside;
  });
  return inside;
};

describe('coastline', () => {
  it('stays small and inside the map', () => {
    expect(COASTLINE.length).toBeLessThan(40 * 1024);
    expect(rings.length).toBeGreaterThan(100);
    for (const [x, y] of rings.flat()) {
      expect(x).toBeGreaterThan(-0.01);
      expect(x).toBeLessThan(800.01);
      expect(y).toBeGreaterThan(-0.01);
      expect(y).toBeLessThan(400.01);
    }
  });

  it('has no line across the map', () => {
    const near = (a, b, edge) => Math.abs(a - edge) < 0.01 && Math.abs(b - edge) < 0.01;
    const long = rings.flatMap(ring => ring.map((b, i) => [ring.at(i - 1), b])).filter(([a, b]) =>
      Math.hypot(b[0] - a[0], b[1] - a[1]) > 30 && !near(a[0], b[0], 0) && !near(a[0], b[0], 800) && !near(a[1], b[1], 400));
    expect(long).toEqual([]);
  });

  it.each([
    ['Sofia', 23.32, 42.7], ['Madrid', -3.7, 40.4], ['Honshu', 138.5, 36.3], ['Chukotka, east of 180', -175, 66.5],
    ['Chukotka, west of 180', 178, 67], ['South Pole', 0, -89.5], ['Patagonia', -70, -50],
  ])('%s is land', (_, lon, lat) => expect(isLand(lon, lat)).toBe(true));

  it.each([
    ['Black Sea', 34, 43.3], ['west of Gibraltar', -8, 35.5], ['Alboran Sea', -3, 36], ['Drake Passage', -67, -59],
    ['Sea of Japan', 135, 39.5], ['Pacific', -150, 0], ['Caspian Sea', 51, 41],
  ])('%s is water', (_, lon, lat) => expect(isLand(lon, lat)).toBe(false));
});
