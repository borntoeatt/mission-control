export const MINUTE = 60 * 1000, HOUR = 60 * MINUTE;
export const CONFIG = {
  lat: 42.6977, lon: 23.3219, city: "Sofia", timeZone: "Europe/Sofia",
  nasaKey: "DEMO_KEY",
  // The NASA panels cost 5 requests per refresh and DEMO_KEY allows 50 a day.
  refresh: { iss: 10 * 1000, weather: 5 * MINUTE, quakes: 5 * MINUTE, launch: 30 * MINUTE, sun: HOUR, crew: 6 * HOUR, nasa: 6 * HOUR },
  requestTimeout: 15 * 1000,
  // Estimate: about 8.2 billion in mid-2024, growing by about 2.3 people a second.
  population: { base: 8200000000, at: Date.UTC(2024, 6, 1), perSecond: 2.3 },
};
