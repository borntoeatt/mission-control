import { expect, test } from "vitest";
import { toX, toY, trailSegments } from "./map.js";

test("projects onto the 800x400 map", () => {
  expect([toX(-180), toX(0), toX(180)]).toEqual([0, 400, 800]);
  expect([toY(90), toY(0), toY(-90)]).toEqual([0, 200, 400]);
});

test("splits the trail only where it crosses the 180° line", () => {
  const at = lon => ({ lon, lat: 0 });
  expect(trailSegments([])).toEqual([]);
  expect(trailSegments([at(-10), at(0), at(10)])).toEqual([[at(-10), at(0), at(10)]]);
  expect(trailSegments([at(170), at(179), at(-179), at(-170)])).toEqual([[at(170), at(179)], [at(-179), at(-170)]]);
  expect(trailSegments([at(-179), at(179)])).toEqual([[at(-179)], [at(179)]]);
});
