import { geomagneticLatitude, observerAt, sunAltitude } from "./sky.js";

const HOUR = 60 * 60 * 1000;
export const STEP = 3 * HOUR;
const MAX_STEPS = 25; // now and 3 days ahead

// Keeps the rows that make sense, in time order. Times are UTC without a Z.
export function parseKp(rows) {
  if (!Array.isArray(rows)) throw new Error("Aurora: reply is not a list");
  const byTime = new Map();
  for (const row of rows) {
    const tag = row?.time_tag;
    if (typeof tag !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?Z?$/.test(tag)) continue;
    const at = Date.parse(tag.endsWith("Z") ? tag : `${tag}Z`);
    const kp = row.kp === null || row.kp === "" ? NaN : Number(row.kp);
    if (Number.isFinite(at) && kp >= 0 && kp <= 9) byTime.set(at, { at, kp, predicted: row.observed === "predicted" });
  }
  return [...byTime.values()].sort((a, b) => a.at - b.at);
}

// NOAA's storm scale: 0 is no storm, 1 to 5 are G1 to G5. Kp comes in thirds
// (5- is 4.67 and already counts as G1), but G5 is only for a full 9.
export const stormLevel = kp => (kp >= 9 ? 5 : Math.max(0, Math.min(8, Math.round(kp)) - 4));

// SWPC: the oval's edge is near 66 degrees geomagnetic at Kp 0 and comes about
// 2 degrees closer per Kp. A bright aurora can be seen from about 1000 km
// (9 degrees) away. https://www.spaceweather.gov/content/tips-viewing-aurora
export const kpNeeded = (lat, lon) => Math.ceil((66 - 9 - geomagneticLatitude(lat, lon)) / 2);

function isDark(from, to, observer) {
  for (let t = from; t <= to; t += HOUR / 2) if (sunAltitude(t, observer) < -12) return true;
  return false;
}

// What the panel shows at the time `now`. A step with no usable row is a gap
// (kp is null), so the bars stay in their right place on the time axis.
export function summarize(rows, now, { lat, lon }) {
  const current = rows.find(r => r.at <= now && now < r.at + STEP) ?? null;
  const ahead = rows.filter(r => r.at > now);
  const peak = ahead.reduce((best, r) => (best && best.kp >= r.kp ? best : r), null);
  const known = new Map(rows.map(r => [r.at, r]));
  const steps = [], first = Math.floor(now / STEP) * STEP, last = ahead.at(-1)?.at ?? first;
  for (let at = first; at <= last && steps.length < MAX_STEPS; at += STEP) steps.push(known.get(at) ?? { at, kp: null, predicted: true });

  const needed = kpNeeded(lat, lon), observer = observerAt(lat, lon);
  const strong = [current, ...ahead].filter(r => r && r.kp >= needed);
  const dark = strong.filter(r => isDark(Math.max(r.at, now), r.at + STEP, observer));
  const strongest = (dark.length ? dark : strong).reduce((best, r) => (best && best.kp >= r.kp ? best : r), null);
  const top = Math.max(-1, current?.kp ?? -1, peak?.kp ?? -1);
  const chance = dark.length ? "possible" : strong.length ? "daylight" : top >= needed - 1 ? "unlikely" : "no";
  return { current, peak, steps, needed, chance, chanceAt: strongest?.at ?? null };
}
