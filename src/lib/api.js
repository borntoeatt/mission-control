import { useEffect, useState } from "react";
import { CONFIG, MINUTE } from "../config.js";

// The cache in front of the NASA and launch APIs (nginx/api-cache.conf) serves
// its last good copy when an API fails. onStale gets the time of that copy.
export async function fetchJson(url, signal, onStale) {
  const res = await fetch(url, { signal });
  if (!res.ok) { const e = new Error(`HTTP ${res.status} from ${new URL(url, location.href).host}`); e.status = res.status; throw e; }
  if (res.headers.get("X-Cache-Status") === "STALE") onStale?.(Date.parse(res.headers.get("X-Fetched-At")) || Date.now());
  return res.json();
}

// Loads data now and then every refreshMs. A failed load keeps the last good
// data and is retried sooner, with growing pauses (not after a 429, which
// would only burn more of the quota). `load` gets a fetchJson that is aborted
// on timeout, and must throw when the reply is not usable.
export function useApi(load, refreshMs) {
  const [state, setState] = useState({ data: null, updatedAt: null, failed: false });
  useEffect(() => {
    let stopped = false, timer, ctrl, failures = 0;
    const run = async () => {
      let wait = refreshMs;
      ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), CONFIG.requestTimeout);
      try {
        let staleSince = null;
        const data = await load(url => fetchJson(url, ctrl.signal, time => { staleSince = Math.min(staleSince ?? time, time); }));
        if (stopped) return;
        failures = 0;
        setState({ data, updatedAt: staleSince ?? Date.now(), failed: staleSince !== null });
      } catch (e) {
        if (stopped) return;
        console.warn("Feed failed:", e.message);
        const longest = Math.max(refreshMs, 5 * MINUTE);
        wait = e.status === 429 ? longest : Math.min(15 * 1000 * 2 ** failures, longest);
        failures++;
        setState(s => ({ ...s, failed: true }));
      } finally { clearTimeout(timeout); }
      timer = setTimeout(run, wait);
    };
    run();
    return () => { stopped = true; clearTimeout(timer); ctrl?.abort(); };
  }, []);
  const status = state.data ? (state.failed ? "STALE" : "LIVE") : state.failed ? "ERR" : "LOADING";
  return { ...state, status };
}
