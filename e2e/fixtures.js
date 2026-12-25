// Mock replies for every external request. To cover a new panel, add its title
// to FEED_PANELS and its request to FEEDS. A request that matches no `url`
// (compared as a prefix) fails the test.
export const NOW = "2026-06-15T10:00:00Z";
const before = minutes => new Date(Date.parse(NOW) - minutes * 60 * 1000);

export const FEED_PANELS = [
  "Weather — Sofia", "ISS Live Tracker", "Humans in Space", "Seismic Activity — 24h (M2.5+)", "Space Weather — 7 Days",
  "Next SpaceX Launch", "Solar Times — Sofia", "Near-Earth Objects — Today", "NASA — Astronomy Picture of the Day",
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
    url: "https://api.nasa.gov/neo/rest/v1/feed",
    json: { near_earth_objects: { "2026-06-15": [
      asteroid("(2026 AB1)", 20, 44, 12.4, false), asteroid("(2020 QX9)", 140, 310, 3.2, true), asteroid("433 Example", 900, 2000, 61.7, false),
      asteroid("(2019 CD4)", 8, 18, 25.9, false), asteroid("(2021 EF7)", 33, 75, 44.1, false), asteroid("(2018 GH2)", 60, 130, 18.8, false),
      asteroid("(2015 JK5)", 5, 11, 70.3, false),
    ] } },
  },
  flares: { url: "https://api.nasa.gov/DONKI/FLR", json: [{ beginTime: before(300), classType: "M1.2" }, { beginTime: before(3000), classType: "C5.0" }] },
  storms: { url: "https://api.nasa.gov/DONKI/GST", json: [{ startTime: before(1500), allKpIndex: [{ kpIndex: 5 }, { kpIndex: 6 }] }] },
  cmes: { url: "https://api.nasa.gov/DONKI/CME", json: [{ startTime: before(700), note: "Faint eruption seen to the east by two coronagraphs, source region not yet confirmed by analysts." }] },
  apod: {
    url: "https://api.nasa.gov/planetary/apod",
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
    url: "https://ll.thespacedevs.com/2.3.0/launches/upcoming/",
    json: { results: [{ name: "Falcon 9 Block 5 | Starlink Group 12-34", net: "2026-06-17T14:30:00Z", pad: { name: "Space Launch Complex 40" }, rocket: { configuration: { name: "Falcon 9" } }, status: { abbrev: "Go" } }] },
  },
};
