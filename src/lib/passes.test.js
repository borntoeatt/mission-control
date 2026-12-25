import { describe, expect, it } from "vitest";
import { compass, findPasses, MAX_SUN_ALTITUDE, parseTle } from "./passes.js";
import { observerAt, sunAltitude } from "./sky.js";

const LINE1 = "1 25544U 98067A   26358.73547471  .00006471  00000+0  12131-3 0  9990";
const LINE2 = "2 25544  51.6325  76.9731 0006649 163.5751 196.5455 15.49982212601296";
const SOFIA = { lat: 42.6977, lon: 23.3219 };
const FROM = Date.parse("2026-12-25T10:00:00Z");
const find = more => findPasses({ line1: LINE1, line2: LINE2, ...SOFIA, from: FROM, ...more });

describe("findPasses", () => {
  // The expected values come from Skyfield with JPL's DE421 for the sun.
  const expected = [
    ["2026-12-26T04:08:17Z", 192, 24, "N", "ENE"],
    ["2026-12-27T03:21:52Z", 49, 14, "NE", "ENE"],
    ["2026-12-27T04:54:47Z", 352, 63, "NW", "ESE"],
  ];
  it.each(expected.map((e, i) => [i, ...e]))("matches Skyfield for pass %i", (i, start, seconds, height, appears, leaves) => {
    const pass = find()[i];
    expect(Math.abs(pass.start - Date.parse(start))).toBeLessThan(3000);
    expect(Math.abs((pass.end - pass.start) / 1000 - seconds)).toBeLessThan(4);
    expect(Math.abs(pass.maxElevation - height)).toBeLessThan(1);
    expect([pass.appears, pass.leaves]).toEqual([appears, leaves]);
  });

  it("finds all ten passes of the week, in order and in a dark sky", () => {
    const passes = find();
    expect(passes).toHaveLength(10);
    expect(passes.map(p => p.start)).toEqual(passes.map(p => p.start).sort((a, b) => a - b));
    for (const p of passes) expect(sunAltitude(p.start, observerAt(SOFIA.lat, SOFIA.lon))).toBeLessThan(MAX_SUN_ALTITUDE + 0.01);
  });

  it("keeps a pass that is under way, with its real start", () => {
    const [first] = find();
    const [again] = find({ from: (first.start + first.end) / 2 });
    expect(Math.abs(again.start - first.start)).toBeLessThan(1000);
    expect(find({ from: first.end + 1000 })[0].start).toBeGreaterThan(first.end);
  });

  it("returns nothing when no pass is visible in the window", () => {
    expect(find({ days: 0.5 })).toEqual([]);
  });
});

describe("parseTle", () => {
  it("accepts elements up to 7 days old", () => {
    expect(() => parseTle(LINE1, LINE2, Date.parse("2026-12-31T17:00:00Z"))).not.toThrow();
    expect(() => parseTle(LINE1, LINE2, Date.parse("2026-12-31T18:00:00Z"))).toThrow("TLE is from 2026-12-24");
  });
  it.each([[undefined, undefined], ["", ""], [LINE2, LINE1], [LINE1.slice(0, 40), LINE2], [LINE1, LINE2.replace("51.6325", "51.6335")]])("rejects a malformed TLE", (a, b) => {
    expect(() => parseTle(a, b, FROM)).toThrow("malformed TLE");
  });
});

it("names compass points", () => {
  expect([0, 11, 12, 90, 225, 349, 360, -90].map(compass)).toEqual(["N", "N", "NNE", "E", "SW", "N", "N", "W"]);
});
