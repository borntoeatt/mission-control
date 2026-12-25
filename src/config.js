export const MINUTE = 60 * 1000, HOUR = 60 * MINUTE;
export const CONFIG = {
  lat: 42.6977, lon: 23.3219, city: "Sofia", timeZone: "Europe/Sofia",
  // NASA and launch data come from our own cache, which decides when to ask the
  // real API again (nginx/api-cache.conf).
  refresh: { iss: 10 * 1000, weather: 5 * MINUTE, quakes: 5 * MINUTE, launch: 15 * MINUTE, sun: HOUR, crew: 6 * HOUR, nasa: HOUR },
  requestTimeout: 15 * 1000,
  // Estimate: about 8.2 billion in mid-2024, growing by about 2.3 people a second.
  population: { base: 8200000000, at: Date.UTC(2024, 6, 1), perSecond: 2.3 },
};
