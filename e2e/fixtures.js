// Mock replies for every external request. To cover a new panel, add its title
// to FEED_PANELS and its request to FEEDS. A request that matches no `url`
// (compared as a prefix, without this site's own address) fails the test.
export const NOW = "2026-06-15T10:00:00Z";
const before = minutes => new Date(Date.parse(NOW) - minutes * 60 * 1000);

export const FEED_PANELS = [
  "Weather — Sofia", "ISS Live Tracker", "Humans in Space", "Seismic Activity — 24h (M2.5+)", "Space Weather — 7 Days",
  "ISS Passes — Sofia", "Aurora Forecast", "Next SpaceX Launch", "Solar Times — Sofia", "Near-Earth Objects — Today", "NASA — Astronomy Picture of the Day",
];

const quake = (mag, place, minutes, lon, lat) => ({ properties: { mag, place, time: before(minutes).getTime() }, geometry: { coordinates: [lon, lat, 10] } });
const asteroid = (name, min, max, lunar, hazardous) => ({
  name, is_potentially_hazardous_asteroid: hazardous,
  estimated_diameter: { meters: { estimated_diameter_min: min, estimated_diameter_max: max } },
  close_approach_data: [{ miss_distance: { lunar: String(lunar) } }],
});

export const FEEDS = {
  weather: {
    url: "https://api.open-meteo.com/v1/forecast",
    json: {
      current: { temperature_2m: 24.3, relative_humidity_2m: 48, wind_speed_10m: 11.5, weather_code: 2, apparent_temperature: 25.1 },
      hourly: {
        time: Array.from({ length: 12 }, (_, i) => `2026-06-15T${13 + i < 24 ? 13 + i : `0${i - 11}`}:00`),
        temperature_2m: [24, 25, 26, 26, 25, 24, 22, 20, 19, 18, 17, 16],
        weather_code: [2, 2, 1, 1, 3, 61, 61, 3, 2, 1, 0, 0],
      },
    },
  },
  // Before `iss`, whose address is a prefix of this one. The epoch is moved to NOW.
  tle: { url: "https://api.wheretheiss.at/v1/satellites/25544/tles", json: {
    line1: "1 25544U 98067A   26166.20000000  .00006471  00000+0  12131-3 0  9991", line2: "2 25544  51.6325  76.9731 0006649 163.5751 196.5455 15.49982212601296",
  } },
  kp: {
    url: "https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json",
    json: Array.from({ length: 40 }, (_, i) => ({ time_tag: new Date(Date.parse("2026-06-13T00:00:00Z") + i * 3 * 3600e3).toISOString().slice(0, 19), kp: [1.33, 2, 2.67, 5.33, 3][i % 5], observed: i < 20 ? "observed" : "predicted", noaa_scale: null })),
  },
  iss: { url: "https://api.wheretheiss.at/v1/satellites/25544", json: { latitude: 12.3456, longitude: -45.6789, altitude: 420.5, velocity: 27580.3, visibility: "daylight" } },
  crew: {
    url: "https://raw.githubusercontent.com/corquaid/international-space-station-APIs/main/JSON/people-in-space.json",
    json: { people: [{ name: "Ada Example", iss: true, spacecraft: "Dragon" }, { name: "Boris Example", iss: true, spacecraft: "Soyuz" }, { name: "Chen Example", iss: false, spacecraft: "Shenzhou" }] },
  },
  sun: {
    url: "https://api.sunrise-sunset.org/json",
    json: { status: "OK", results: {
      sunrise: "2026-06-15T02:47:00+00:00", sunset: "2026-06-15T18:07:00+00:00", solar_noon: "2026-06-15T10:27:00+00:00", day_length: 55200,
      civil_twilight_begin: "2026-06-15T02:13:00+00:00", civil_twilight_end: "2026-06-15T18:41:00+00:00",
    } },
  },
  neo: {
    url: "/api/nasa/neo",
    json: { near_earth_objects: { "2026-06-15": [
      asteroid("(2026 AB1)", 20, 44, 12.4, false), asteroid("(2020 QX9)", 140, 310, 3.2, true), asteroid("433 Example", 900, 2000, 61.7, false),
      asteroid("(2019 CD4)", 8, 18, 25.9, false), asteroid("(2021 EF7)", 33, 75, 44.1, false), asteroid("(2018 GH2)", 60, 130, 18.8, false),
      asteroid("(2015 JK5)", 5, 11, 70.3, false),
    ] } },
  },
  flares: { url: "/api/nasa/flr", json: [{ beginTime: before(300), classType: "M1.2" }, { beginTime: before(3000), classType: "C5.0" }] },
  storms: { url: "/api/nasa/gst", json: [{ startTime: before(1500), allKpIndex: [{ kpIndex: 5 }, { kpIndex: 6 }] }] },
  cmes: { url: "/api/nasa/cme", json: [{ startTime: before(700), note: "Faint eruption seen to the east by two coronagraphs, source region not yet confirmed by analysts." }] },
  apod: {
    url: "/api/nasa/apod",
    json: { title: "A Test Nebula", date: "2026-06-15", media_type: "image", url: "https://apod.nasa.gov/apod/image/test.png", explanation: "Clouds of gas and dust glow around a young cluster of stars. ".repeat(8) },
  },
  apodImage: {
    url: "https://apod.nasa.gov/apod/image/",
    contentType: "image/png",
    body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64"),
  },
  quakes: {
    url: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson",
    json: { features: [
      quake(6.1, "112 km SSW of Severo-Kuril'sk, a place with a rather long name, Russia", 12, 155.6, 49.8), quake(4.7, "30 km E of Hualien City, Taiwan", 95, 121.9, 23.9),
      quake(3.2, "8 km W of Cobb, CA", 260, -122.8, 38.8), quake(2.6, "Southern Alaska", 610, -150.2, 61.4), quake(5.0, "South Sandwich Islands region", 1200, -26.1, -57.9),
    ] },
  },
  launch: {
    url: "/api/launches",
    json: { results: [{ name: "Falcon 9 Block 5 | Starlink Group 12-34", net: "2026-06-17T14:30:00Z", pad: { name: "Space Launch Complex 40" }, rocket: { configuration: { name: "Falcon 9" } }, status: { abbrev: "Go" } }] },
  },
};
