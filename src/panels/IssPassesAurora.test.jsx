import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AuroraBody, loadAurora } from "./Aurora.jsx";
import { IssPassesBody, loadIssPasses } from "./IssPasses.jsx";

beforeEach(() => { vi.useFakeTimers({ now: Date.parse("2026-12-25T10:00:00Z") }); });
afterEach(() => vi.useRealTimers());

const text = element => renderToStaticMarkup(element).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const TLE = {
  line1: "1 25544U 98067A   26358.73547471  .00006471  00000+0  12131-3 0  9990",
  line2: "2 25544  51.6325  76.9731 0006649 163.5751 196.5455 15.49982212601296",
};

it("shows the next three passes in Sofia time", async () => {
  const data = await loadIssPasses(async () => TLE);
  const shown = text(<IssPassesBody data={data}/>);
  expect(shown).toContain("Sat 26 Dec 06:08 N → ENE");
  expect(shown.match(/Max height/g)).toHaveLength(3);
});

it("drops passes that are over and says when none are left", async () => {
  const data = await loadIssPasses(async () => TLE);
  vi.setSystemTime(data[0].end + 1);
  expect(text(<IssPassesBody data={data}/>)).not.toContain("26 Dec");
  expect(text(<IssPassesBody data={[]}/>)).toContain("No visible passes in the next 7 days");
});

it("fails on an unusable TLE reply", async () => {
  await expect(loadIssPasses(async () => ({}))).rejects.toThrow("malformed TLE");
  await expect(loadIssPasses(async () => null)).rejects.toThrow("malformed TLE");
});

const rows = [["2026-12-25T09:00:00", 2.33], ["2026-12-25T12:00:00", 3], ["2026-12-25T21:00:00", 8.67]].map(([time_tag, kp]) => ({ time_tag, kp, observed: "predicted", noaa_scale: null }));

it("shows Kp now, the peak in Sofia time and the odds", async () => {
  const shown = text(<AuroraBody data={await loadAurora(async () => rows)}/>);
  expect(shown).toContain("Kp now 2.3 Quiet");
  expect(shown).toContain("Forecast peak 8.7 Fri 23:00-02:00");
  expect(shown).toContain("Possible around Fri 23:00");
  expect(text(<AuroraBody data={await loadAurora(async () => rows.slice(0, 2))}/>)).toContain("No. Sofia is far south");
});

it("fails when every Kp value is old", async () => {
  await expect(loadAurora(async () => [{ ...rows[0], time_tag: "2026-12-20T00:00:00" }])).rejects.toThrow("no Kp values");
});
