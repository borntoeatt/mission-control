import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { loadApod } from "./Apod.jsx";
import { loadCrew } from "./Crew.jsx";
import { loadIss } from "./Iss.jsx";
import { loadLaunch } from "./Launch.jsx";
import { loadNeo } from "./Neo.jsx";
import { loadQuakes } from "./Quakes.jsx";
import { loadSpaceWeather } from "./SpaceWeather.jsx";
import { loadSun } from "./Sun.jsx";
import { loadWeather } from "./Weather.jsx";

const gives = body => async () => body;

beforeEach(() => { vi.useFakeTimers({ now: new Date("2026-06-15T10:00:00Z") }); });
afterEach(() => { vi.useRealTimers(); });

test.each([
  ["Apod", loadApod], ["Crew", loadCrew], ["Iss", loadIss], ["Launch", loadLaunch], ["Neo", loadNeo],
  ["Quakes", loadQuakes], ["SpaceWeather", loadSpaceWeather], ["Sun", loadSun], ["Weather", loadWeather],
])("load%s rejects an unusable body and passes on a failed request", async (_, load) => {
  await expect(load(gives({}))).rejects.toThrow();
  const error = Object.assign(new Error("HTTP 429"), { status: 429 });
  await expect(load(async () => { throw error; })).rejects.toBe(error);
});

test("loadCrew and loadLaunch reject an empty list", async () => {
  await expect(loadCrew(gives({ people: [] }))).rejects.toThrow();
  await expect(loadLaunch(gives({ results: [] }))).rejects.toThrow();
});

test("loadIss rejects a position that is not a number", async () => {
  await expect(loadIss(gives({ latitude: "1", longitude: 2, altitude: 3, velocity: 4 }))).rejects.toThrow();
});

test("loadLaunch skips launches that have flown and falls back to the first", async () => {
  const flown = { name: "Flown", net: "2026-06-15T09:00:00Z" }, older = { name: "Older", net: "2026-06-14T09:00:00Z" };
  const next = { name: "Next", net: "2026-06-16T09:00:00Z", pad: { name: "Pad 1" }, rocket: { configuration: { name: "Falcon 9" } }, status: { abbrev: "Go" } };
  expect(await loadLaunch(gives({ results: [flown, next] }))).toEqual({ name: "Next", net: next.net, pad: "Pad 1", rocket: "Falcon 9", confirmed: true });
  expect(await loadLaunch(gives({ results: [flown, older] }))).toMatchObject({ name: "Flown", pad: "TBD", rocket: "Unknown rocket", confirmed: false });
});

test("loadQuakes drops quakes without a magnitude and accepts a quiet day", async () => {
  const quake = mag => ({ properties: { mag, place: "Here", time: 1 }, geometry: { coordinates: [10, 20, 5] } });
  expect(await loadQuakes(gives({ features: [quake(null), quake(4.2)] }))).toEqual([{ mag: 4.2, place: "Here", time: 1, lon: 10, lat: 20 }]);
  expect(await loadQuakes(gives({ features: [] }))).toEqual([]);
});

test("loadNeo sorts by distance and drops objects without one", async () => {
  const neo = (name, approaches) => ({ name, is_potentially_hazardous_asteroid: false, estimated_diameter: { meters: { estimated_diameter_min: 10, estimated_diameter_max: 20 } }, close_approach_data: approaches });
  const at = lunar => [{ miss_distance: { lunar } }];
  const list = await loadNeo(gives({ near_earth_objects: { "2026-06-15": [neo("(Far)", at("30.5")), neo("(Unknown)", []), neo("(Near)", at("4"))] } }));
  expect(list.map(n => [n.name, n.distance, n.diameter])).toEqual([["Near", 4, 15], ["Far", 30.5, 15]]);
});

test("loadSpaceWeather keeps the last 7 days and names what did not arrive", async () => {
  const { events, missing } = await loadSpaceWeather(async url => {
    if (url.includes("/gst")) throw new Error("HTTP 503");
    if (url.includes("/cme")) return { error: "not a list" };
    return [{ beginTime: "2026-06-01T00:00Z", classType: "X9.0" }, { beginTime: "2026-06-14T00:00Z", classType: "C1.0" }, { beginTime: "2026-06-15T00:00Z", classType: "M2.0" }];
  });
  expect(events.map(e => e.detail)).toEqual(["Class M2.0", "Class C1.0"]);
  expect(missing).toEqual(["Geomagnetic storms", "Coronal mass ejections"]);
  expect(await loadSpaceWeather(gives([]))).toEqual({ events: [], missing: [] });
});
