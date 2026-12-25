import { describe, expect, it } from "vitest";
import { kpNeeded, parseKp, stormLevel, summarize, STEP } from "./kp.js";
import { geomagneticLatitude } from "./sky.js";

const SOFIA = { lat: 42.6977, lon: 23.3219 };
const NOW = Date.parse("2026-12-25T10:00:00Z"); // in the 09:00 step
const row = (time_tag, kp, observed = "predicted") => ({ time_tag, kp, observed, noaa_scale: null });
const week = (values, first = "2026-12-25T09:00:00Z") => values.map((kp, i) => row(new Date(Date.parse(first) + i * STEP).toISOString().slice(0, 19), kp));
const at = (values, now = NOW) => summarize(parseKp(week(values)), now, SOFIA);

describe("parseKp", () => {
  it("reads times as UTC and sorts them", () => {
    expect(parseKp([row("2026-12-25T03:00:00", 2.33), row("2026-12-25T00:00:00", 1, "observed")])).toEqual([
      { at: Date.UTC(2026, 11, 25, 0), kp: 1, predicted: false },
      { at: Date.UTC(2026, 11, 25, 3), kp: 2.33, predicted: true },
    ]);
  });
  it("drops rows it cannot use", () => {
    expect(parseKp([null, 5, {}, ["time_tag", "kp"], row("soon", 2), row(null, 2), row("2026-12-25T00:00:00", null), row("2026-12-25T00:00:00", "x"), row("2026-12-25T00:00:00", -1), row("2026-12-25T00:00:00", 12), row("2026-13-45T00:00:00", 2)])).toEqual([]);
  });
  it("throws when the reply is not a list", () => {
    expect(() => parseKp({ error: "down" })).toThrow("not a list");
    expect(() => parseKp(null)).toThrow("not a list");
  });
});

it("maps Kp to NOAA storm levels", () => {
  expect([0, 4.33, 4.67, 5, 6, 7, 8, 8.67, 9].map(stormLevel)).toEqual([0, 0, 1, 1, 2, 3, 4, 4, 5]);
});

it("puts Sofia near 41 degrees geomagnetic, so it needs about Kp 8", () => {
  expect(geomagneticLatitude(SOFIA.lat, SOFIA.lon)).toBeCloseTo(41.1, 0);
  expect(kpNeeded(SOFIA.lat, SOFIA.lon)).toBe(8);
  expect(kpNeeded(64.1, -21.9)).toBeLessThanOrEqual(0); // Reykjavik
});

describe("summarize", () => {
  it("finds the current value and the earliest highest step ahead", () => {
    const s = at([5, 2, 4, 4, 1]);
    expect(s.current.kp).toBe(5);
    expect(s.peak).toMatchObject({ kp: 4, at: Date.parse("2026-12-25T15:00:00Z") });
    expect(s.steps).toHaveLength(5);
    expect(s.chance).toBe("no");
  });
  it("leaves a gap for a missing step, also when it is the current one", () => {
    const s = summarize(parseKp([row("2026-12-25T12:00:00", 2), row("2026-12-25T18:00:00", 3)]), NOW, SOFIA);
    expect(s.current).toBeNull();
    expect(s.steps.map(x => x.kp)).toEqual([null, 2, null, 3]);
  });
  it("does not draw endless steps for a row far in the future", () => {
    expect(summarize(parseKp([row("2099-01-01T00:00:00", 2)]), NOW, SOFIA).steps).toHaveLength(25);
  });
  it("copes with no rows", () => {
    expect(summarize([], NOW, SOFIA)).toMatchObject({ current: null, peak: null, chance: "no", chanceAt: null });
  });
  it("calls an extreme storm possible only when it is dark", () => {
    expect(at([2, 2, 2, 2, 8.33])).toMatchObject({ chance: "possible", chanceAt: Date.parse("2026-12-25T21:00:00Z") });
    expect(at([8.33, 2, 2])).toMatchObject({ chance: "daylight" }); // 09-12 UTC
    expect(at([2, 2, 2, 2, 7])).toMatchObject({ chance: "unlikely" });
    expect(at([2, 2, 2, 2, 6])).toMatchObject({ chance: "no" });
  });
});
