import { useEffect, useState } from "react";

// Full screen for a wall display. Also keeps the screen awake where the browser
// allows it. The lock is lost whenever the page is hidden, so ask again.
export function FullScreenButton() {
  const [on, setOn] = useState(Boolean(document.fullscreenElement));
  useEffect(() => {
    const update = () => setOn(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  useEffect(() => {
    if (!on || !navigator.wakeLock) return;
    let lock, stopped = false;
    const keepAwake = async () => {
      if (document.visibilityState !== "visible") return;
      try { lock = await navigator.wakeLock.request("screen"); if (stopped) lock.release(); } catch { /* refused, for example on low battery */ }
    };
    keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    return () => { stopped = true; document.removeEventListener("visibilitychange", keepAwake); lock?.release(); };
  }, [on]);
  // iPhones have no full-screen mode for pages.
  if (!document.fullscreenEnabled) return null;
  const toggle = () => (on ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  return <button type="button" className="full-screen" onClick={toggle}>{on ? "EXIT FULL SCREEN" : "FULL SCREEN"}</button>;
}
