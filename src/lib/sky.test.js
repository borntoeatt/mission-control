import { expect, it } from "vitest";
import { isSunlit, observerAt, sunAltitude } from "./sky.js";

// Expected values: Skyfield with JPL's DE421.
it.each([["2026-12-25T04:30:00Z", -15.028], ["2026-06-21T10:24:00Z", 70.717], ["2026-03-20T18:00:00Z", -15.578]])("sun altitude over Sofia at %s", (time, altitude) => {
  expect(Math.abs(sunAltitude(Date.parse(time), observerAt(42.6977, 23.3219)) - altitude)).toBeLessThan(0.05);
});

it("knows when the earth hides the sun", () => {
  const sun = { x: 149597870, y: 0, z: 0 };
  expect(isSunlit({ x: 6800, y: 0, z: 0 }, sun)).toBe(true);
  expect(isSunlit({ x: -6800, y: 0, z: 0 }, sun)).toBe(false);
  expect(isSunlit({ x: -2000, y: 6500, z: 0 }, sun)).toBe(true); // behind, but over the edge
});
