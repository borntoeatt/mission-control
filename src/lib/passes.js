import { ecfToLookAngles, eciToEcf, gstime, propagate, twoline2satrec } from "satellite.js";
import { DEG, isSunlit, observerAt, sunAltitude, sunAt } from "./sky.js";

const SECOND = 1000, DAY = 24 * 60 * 60 * SECOND;
export const MIN_ELEVATION = 10; // lower than this, buildings and haze hide it
export const MAX_SUN_ALTITUDE = -6; // civil twilight: dark enough for the ISS
export const MAX_TLE_AGE_DAYS = 7; // the orbit drifts from older elements

const COARSE = 60 * SECOND, FINE = 10 * SECOND, PRECISION = 100; // ms

const POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
export const compass = degrees => POINTS[Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16];

// The last digit of a line is the sum of the others (a minus counts as 1).
const checks = (line, number) => typeof line === "string" && line.length === 69 && line.startsWith(`${number} `)
  && [...line.slice(0, 68)].reduce((sum, c) => sum + (c === "-" ? 1 : Number(c) || 0), 0) % 10 === Number(line[68]);

// Turns the two lines into a satellite record, or throws when they are
// malformed or too old to give usable times.
export function parseTle(line1, line2, now) {
  if (!checks(line1, 1) || !checks(line2, 2)) throw new Error("ISS passes: malformed TLE");
  const satrec = twoline2satrec(line1, line2);
  const epoch = (satrec.jdsatepoch + (satrec.jdsatepochF ?? 0) - 2440587.5) * DAY;
  if (satrec.error || !Number.isFinite(epoch)) throw new Error("ISS passes: malformed TLE");
  if (Math.abs(now - epoch) > MAX_TLE_AGE_DAYS * DAY) throw new Error(`ISS passes: TLE is from ${new Date(epoch).toISOString().slice(0, 10)}`);
  return satrec;
}

// Where the satellite is in the observer's sky.
export function look(satrec, observer, time) {
  const date = new Date(time);
  const position = propagate(satrec, date)?.position;
  if (!position) return { elevation: -90, azimuth: 0, position: null };
  const { elevation, azimuth } = ecfToLookAngles(observer, eciToEcf(position, gstime(date)));
  return { elevation: elevation / DEG, azimuth: azimuth / DEG, position };
}

function isVisible(satrec, observer, time) {
  const { elevation, position } = look(satrec, observer, time);
  if (!position || elevation < MIN_ELEVATION) return false;
  const sun = sunAt(time);
  return sunAltitude(time, observer, sun) < MAX_SUN_ALTITUDE && isSunlit(position, sun);
}

// The moment between `a` and `b` where `test` changes its answer.
function edge(test, a, b) {
  const before = test(a);
  while (Math.abs(b - a) > PRECISION) { const mid = (a + b) / 2; if (test(mid) === before) a = mid; else b = mid; }
  return (a + b) / 2;
}

function highest(satrec, observer, a, b) {
  const height = t => look(satrec, observer, t).elevation;
  while (b - a > PRECISION) {
    const third = (b - a) / 3;
    if (height(a + third) < height(b - third)) a += third; else b -= third;
  }
  return height((a + b) / 2);
}

// Visible passes that end after `from` and start before `from + days`.
// A coarse walk finds when the satellite is up in a dark sky (never shorter
// than some minutes), and only those stretches are looked at closely.
export function findPasses({ line1, line2, lat, lon, heightKm, from, days = 7 }) {
  const satrec = parseTle(line1, line2, from), observer = observerAt(lat, lon, heightKm);
  const visible = t => isVisible(satrec, observer, t);
  const candidate = t => sunAltitude(t, observer) < MAX_SUN_ALTITUDE && look(satrec, observer, t).elevation > 0;
  const until = from + days * DAY, passes = [];
  let began = null;
  // Starting early gives a pass that is under way its real start.
  for (let t = from - 15 * COARSE; t <= until + 15 * COARSE; t += COARSE) {
    if (candidate(t)) { began ??= t; continue; }
    if (began === null) continue;
    let start = null;
    for (let s = began - COARSE; s <= t; s += FINE) {
      const now = visible(s);
      if (now && start === null) start = edge(visible, s - FINE, s);
      if (!now && start !== null) {
        const end = edge(visible, s - FINE, s);
        if (end > from && start < until) passes.push({
          start, end,
          maxElevation: highest(satrec, observer, start, end),
          appears: compass(look(satrec, observer, start).azimuth),
          leaves: compass(look(satrec, observer, end).azimuth),
        });
        start = null;
      }
    }
    began = null;
  }
  return passes;
}
