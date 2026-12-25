import { readFileSync } from "node:fs";
import { FEED_PANELS } from "./fixtures.js";
import { expect, test } from "./test.js";

const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const total = FEED_PANELS.length;

test("all panels render live data", async ({ page, open, panel }) => {
  await open();
  for (const title of FEED_PANELS) await expect(panel(title).locator(".card-status"), title).toHaveText("LIVE");
  await expect(page.locator(".card-status")).toHaveCount(total);
  await expect(page.locator(".header-status")).toHaveText(`${total}/${total} FEEDS LIVE`);
  await expect(page.locator(".header-sub")).toContainText(`v${version}`);

  await expect(panel("Weather — Sofia")).toContainText("Partly cloudy");
  await expect(panel("World Clock")).toContainText("13:00:");
  await expect(panel("ISS Live Tracker")).toContainText("12.3456°");
  await expect(panel("Humans in Space")).toContainText("Ada Example");
  await expect(panel("Seismic Activity — 24h (M2.5+)")).toContainText("Hualien");
  await expect(panel("Space Weather — 7 Days")).toContainText("Class M1.2");
  await expect(panel("Next SpaceX Launch")).toContainText("Starlink Group 12-34");
  await expect(panel("Solar Times — Sofia")).toContainText("15h 20m");
  await expect(panel("Near-Earth Objects — Today").locator(".neo-row").first()).toContainText("2020 QX9");
  await expect(panel("ISS Passes — Sofia").locator(".pass, .passes-none")).not.toHaveCount(0);
  await expect(panel("Aurora Forecast")).toContainText("5.3");
  await expect(panel("Space Fact").locator(".space-fact")).not.toBeEmpty();
  await expect(panel("NASA — Astronomy Picture of the Day").getByRole("img", { name: "A Test Nebula" })).toBeVisible();
});

test("429 from every source leaves the page up with failed panels", async ({ page, mocks, open, panel }) => {
  for (const mock of Object.values(mocks)) mock.status = 429;
  await open();
  for (const title of FEED_PANELS) await expect(panel(title).locator(".card-status"), title).toHaveText("ERR");
  await expect(page.locator(".header-status")).toHaveText(`0/${total} FEEDS LIVE · ${total} FAILED`);
  await expect(panel("World Clock")).toContainText("SOFIA");
});

test("a render crash stays in its panel", async ({ page, mocks, open, panel }) => {
  // Loads fine, but React cannot render an object as text.
  mocks.crew.json = { people: [{ name: { first: "Ada" }, iss: true }] };
  await open();
  await expect(panel("Humans in Space")).toContainText("This panel failed");
  await expect(panel("Humans in Space").locator(".card-status")).toHaveText("ERR");
  await expect(page.locator(".header-status")).toHaveText(`${total - 1}/${total} FEEDS LIVE · 1 FAILED`);
});

test("a feed that fails after a good reply keeps its data, goes stale and recovers", async ({ page, mocks, open, panel }) => {
  const iss = panel("ISS Live Tracker");
  await open();
  await expect(iss.locator(".card-status")).toHaveText("LIVE");

  mocks.iss.status = 500;
  await page.clock.runFor(11 * 1000);
  await expect(iss.locator(".card-status")).toHaveText("STALE · 0m ago");
  await expect(iss).toContainText("12.3456°");
  await expect(page.locator(".header-status")).toHaveText(`${total - 1}/${total} FEEDS LIVE · 1 STALE`);

  mocks.iss.status = 200;
  await page.clock.runFor(16 * 1000);
  await expect(iss.locator(".card-status")).toHaveText("LIVE");
});

test("a stale copy from our cache is shown as stale, with its age", async ({ mocks, open, panel }) => {
  mocks.neo.headers = { "x-cache-status": "STALE", "x-fetched-at": "Mon, 15 Jun 2026 05:00:00 GMT" };
  await open();
  const neo = panel("Near-Earth Objects — Today");
  await expect(neo.locator(".card-status")).toHaveText("STALE · 5h ago");
  await expect(neo).toContainText("2020 QX9");
});

test("both fonts load from this site and reach the SVG labels", async ({ page, open, panel }) => {
  await open();
  await expect(panel("ISS Live Tracker").locator("svg text").first()).toBeVisible();
  const { loaded, used } = await page.evaluate(async () => {
    const plain = family => family.replaceAll('"', "");
    await document.fonts.ready;
    return {
      loaded: [...document.fonts].filter(f => f.status === "loaded").map(f => plain(f.family)),
      used: [...document.querySelectorAll("svg text")].map(t => plain(getComputedStyle(t).fontFamily)),
    };
  });
  expect(new Set(loaded)).toEqual(new Set(["Orbitron", "Share Tech Mono"]));
  expect(used.filter(family => !loaded.includes(family))).toEqual([]);
});

test("full-screen button switches on and off", async ({ page, open }) => {
  await open();
  await page.getByRole("button", { name: "FULL SCREEN" }).click();
  await expect(page.getByRole("button", { name: "EXIT FULL SCREEN" })).toBeVisible();
  await expect(page.locator(".footer")).toBeHidden();
  await page.getByRole("button", { name: "EXIT FULL SCREEN" }).click();
  await expect(page.locator(".footer")).toBeVisible();
});

test("everything fits a 1920x1080 wall display in full screen", async ({ page, open }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await open();
  await page.getByRole("button", { name: "FULL SCREEN" }).click();
  await expect(page.locator(".footer")).toBeHidden();
  expect(await page.evaluate(() => document.querySelector(".dashboard").getBoundingClientRect().height)).toBeLessThanOrEqual(1080);
});

test("all text has a contrast of at least 4.5:1", async ({ page, open }) => {
  await open();
  await page.addStyleTag({ content: "*, *::before, *::after { animation: none !important; }" });
  const low = await page.evaluate(() => {
    const light = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const card = light("rgb(13, 17, 23)");
    return [...document.querySelectorAll(".dashboard *")].filter(el => !el.closest("svg") && [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim()))
      .map(el => [el.className, el.textContent.slice(0, 30), (light(getComputedStyle(el).color) + 0.05) / (card + 0.05)]).filter(([, , ratio]) => ratio < 4.5);
  });
  expect(low).toEqual([]);
});

for (const width of [390, 900, 1400, 1700, 1920]) {
  test(`no horizontal overflow at ${width} px`, async ({ page, open }) => {
    await page.setViewportSize({ width, height: 900 });
    await open();
    await expect(page.locator(".header-status")).toHaveText(`${total}/${total} FEEDS LIVE`);
    // The page hides its overflow, so also look for cards wider than their content box.
    const tooWide = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll(".card")]
      .filter(el => el.scrollWidth > el.clientWidth).map(el => `${el.querySelector(".card-title")?.textContent}: ${el.scrollWidth} > ${el.clientWidth}`));
    expect(tooWide).toEqual([]);
  });
}
