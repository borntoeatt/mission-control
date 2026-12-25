import { useEffect, useState } from "react";

// The current time, updated often enough for a panel that shows minutes.
export function useNow(everyMs = 30 * 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), everyMs); return () => clearInterval(i); }, [everyMs]);
  return now;
}
