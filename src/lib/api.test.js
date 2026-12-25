import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { CONFIG, MINUTE } from "../config.js";
import { fetchJson, useApi } from "./api.js";

const SECOND = 1000;
const reply = (status, body) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
const tick = ms => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("fetchJson returns the body and rejects a non-2xx reply with its status", async () => {
  fetch.mockResolvedValueOnce(reply(200, { a: 1 }));
  await expect(fetchJson("https://example.com/a")).resolves.toEqual({ a: 1 });
  fetch.mockResolvedValueOnce(reply(503, { a: 1 }));
  await expect(fetchJson("https://example.com/a")).rejects.toMatchObject({ status: 503, message: "HTTP 503 from example.com" });
});

test("fetchJson rejects a body that is not JSON", async () => {
  fetch.mockResolvedValueOnce(reply(200, "<html>"));
  await expect(fetchJson("https://example.com/a")).rejects.toThrow();
});

const start = refreshMs => renderHook(() => useApi(getJson => getJson("https://example.com/a"), refreshMs)).result;

test("useApi goes LOADING, LIVE, STALE with the old data, then LIVE again", async () => {
  fetch.mockResolvedValueOnce(reply(200, { n: 1 })).mockResolvedValueOnce(reply(500, {})).mockResolvedValueOnce(reply(200, { n: 2 }));
  const result = start(MINUTE);
  expect(result.current.status).toBe("LOADING");
  await tick(0);
  expect(result.current).toMatchObject({ status: "LIVE", data: { n: 1 } });
  await tick(MINUTE);
  expect(result.current).toMatchObject({ status: "STALE", data: { n: 1 } });
  await tick(15 * SECOND);
  expect(result.current).toMatchObject({ status: "LIVE", data: { n: 2 } });
});

test("useApi marks a stale copy from our cache with the time it was fetched", async () => {
  const headers = { "X-Cache-Status": "STALE", "X-Fetched-At": "Mon, 15 Jun 2026 05:00:00 GMT" };
  fetch.mockResolvedValueOnce(new Response("{}", { headers })).mockResolvedValueOnce(reply(200, { n: 2 }));
  const result = start(MINUTE);
  await tick(0);
  expect(result.current).toMatchObject({ status: "STALE", updatedAt: Date.UTC(2026, 5, 15, 5) });
  await tick(MINUTE);
  expect(result.current).toMatchObject({ status: "LIVE", data: { n: 2 } });
});

test("useApi retries a failure after 15 s, then 30 s", async () => {
  fetch.mockImplementation(async () => reply(500, {}));
  const result = start(30 * MINUTE);
  await tick(0);
  expect(result.current.status).toBe("ERR");
  expect(fetch).toHaveBeenCalledTimes(1);
  await tick(15 * SECOND);
  expect(fetch).toHaveBeenCalledTimes(2);
  await tick(29 * SECOND);
  expect(fetch).toHaveBeenCalledTimes(2);
  await tick(SECOND);
  expect(fetch).toHaveBeenCalledTimes(3);
});

test.each([["a slow feed waits its full refresh time", 30 * MINUTE, 30 * MINUTE], ["a fast feed waits 5 minutes", 10 * SECOND, 5 * MINUTE]])("useApi after a 429: %s", async (_, refreshMs, wait) => {
  fetch.mockImplementation(async () => reply(429, {}));
  start(refreshMs);
  await tick(0);
  await tick(wait - SECOND);
  expect(fetch).toHaveBeenCalledTimes(1);
  await tick(SECOND);
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("useApi gives up on a request that hangs", async () => {
  fetch.mockImplementation((_, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))));
  const result = start(MINUTE);
  await tick(CONFIG.requestTimeout - 1);
  expect(result.current.status).toBe("LOADING");
  await tick(1);
  expect(result.current.status).toBe("ERR");
});

test("useApi stops when the panel is gone", async () => {
  fetch.mockImplementation(async () => reply(200, {}));
  const { unmount } = renderHook(() => useApi(getJson => getJson("https://example.com/a"), MINUTE));
  await tick(0);
  unmount();
  await tick(10 * MINUTE);
  expect(fetch).toHaveBeenCalledTimes(1);
});
