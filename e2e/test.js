import { test as base, expect } from "@playwright/test";
import { FEEDS, NOW } from "./fixtures.js";

export { expect };

// `mocks` is this test's own copy of FEEDS: change a `json` or `status` before
// `open()`, or later to change the next reply.
export const test = base.extend({
  mocks: [async ({ page, baseURL }, use) => {
    const mocks = structuredClone(FEEDS), problems = [];
    // structuredClone turns a Buffer into a plain Uint8Array.
    for (const m of Object.values(mocks)) if (m.body) m.body = Buffer.from(m.body);
    page.on("pageerror", e => problems.push(`Uncaught: ${e.message}`));
    await page.route("**/*", route => {
      const url = route.request().url().replace(baseURL, "");
      if (url.startsWith("/") && !url.startsWith("/api/")) return route.continue();
      const mock = Object.values(mocks).find(m => url.startsWith(m.url));
      if (!mock) { problems.push(`Request without a mock: ${url}`); return route.abort(); }
      return route.fulfill({
        status: mock.status ?? 200,
        headers: { "access-control-allow-origin": "*", ...mock.headers },
        contentType: mock.contentType ?? "application/json",
        body: mock.body ?? JSON.stringify(mock.json),
      });
    });
    await use(mocks);
    expect(problems).toEqual([]);
  }, { auto: true }],

  // Opens the dashboard at NOW and skips the boot animation.
  open: async ({ page }, use) => {
    await use(async () => {
      await page.clock.install({ time: new Date(NOW) });
      await page.goto("/");
      await expect(page.locator(".boot-line").first()).toBeVisible();
      await page.clock.runFor(3000);
      await expect(page.locator(".dashboard")).toBeVisible();
    });
  },

  panel: async ({ page }, use) => {
    await use(title => page.locator(".card").filter({ has: page.locator(".card-title").getByText(title, { exact: true }) }));
  },
});
