import { ecfToLookAngles, eciToEcf, gstime } from "satellite.js";

export const DEG = Math.PI / 180;
const DAY = 24 * 60 * 60 * 1000, KM_PER_AU = 149597870.7, EARTH_RADIUS = 6378.137;

// `heightKm` barely matters here, so callers may leave it out.
export const observerAt = (lat, lon, heightKm = 0) => ({ latitude: lat * DEG, longitude: lon * DEG, height: heightKm });

// Position of the sun in km, in the same frame as the satellite. This is the
// Astronomical Almanac's short formula, good to about 0.01 degrees. The sunPos
// in satellite.js 6 is up to a degree off.
export function sunAt(time) {
  const d = time / DAY - 10957.5; // days since 2000-01-01 12:00
  const anomaly = (357.528 + 0.9856003 * d) * DEG, tilt = (23.439 - 0.0000004 * d) * DEG;
  const longitude = (280.46 + 0.9856474 * d + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * DEG;
  const distance = KM_PER_AU * (1.00014 - 0.01671 * Math.cos(anomaly) - 0.00014 * Math.cos(2 * anomaly));
  return { x: distance * Math.cos(longitude), y: distance * Math.cos(tilt) * Math.sin(longitude), z: distance * Math.sin(tilt) * Math.sin(longitude) };
}

// Height of the sun's centre above the horizon in degrees, without refraction.
export const sunAltitude = (time, observer, sun = sunAt(time)) => ecfToLookAngles(observer, eciToEcf(sun, gstime(new Date(time)))).elevation / DEG;

// Whether the earth does not hide the centre of the sun from a satellite.
export function isSunlit(position, sun) {
  const sunDistance = Math.hypot(sun.x, sun.y, sun.z);
  const along = (position.x * sun.x + position.y * sun.y + position.z * sun.z) / sunDistance;
  if (along >= 0) return true; // on the day side
  return Math.hypot(position.x, position.y, position.z) ** 2 - along ** 2 > EARTH_RADIUS ** 2;
}

// Angle between a place and the geomagnetic (dipole) equator. The north
// geomagnetic pole is where IGRF puts it in 2025: 80.8 N, 72.8 W.
const POLE = { lat: 80.8, lon: -72.8 };
export const geomagneticLatitude = (lat, lon) => Math.asin(
  Math.sin(lat * DEG) * Math.sin(POLE.lat * DEG)
  + Math.cos(lat * DEG) * Math.cos(POLE.lat * DEG) * Math.cos((lon - POLE.lon) * DEG)) / DEG;
