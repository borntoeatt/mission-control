import { CONFIG } from "../config.js";
import { timeIn } from "../lib/time.js";
import { findPasses } from "../lib/passes.js";
import { useNow } from "../lib/useNow.js";
import "./IssPasses.css";

const DAYS = 7, SHOWN = 3;

export const loadIssPasses = async getJson => {
  const d = await getJson("https://api.wheretheiss.at/v1/satellites/25544/tles");
  return findPasses({ line1: d?.line1, line2: d?.line2, lat: CONFIG.lat, lon: CONFIG.lon, from: Date.now(), days: DAYS });
};

const day = time => new Intl.DateTimeFormat("en-GB", { timeZone: CONFIG.timeZone, weekday: "short", day: "numeric", month: "short" }).format(time).replace(",", "");
const length = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}`; };

export function IssPassesBody({ data }) {
  const now = useNow();
  const next = data.filter(p => p.end > now).slice(0, SHOWN);
  if (!next.length) return (<div className="passes-none">
    <div className="passes-none-title">No visible passes in the next {DAYS} days</div>
    <div>The ISS still crosses the sky over {CONFIG.city}, but only in daylight or in Earth's shadow. This can last for weeks.</div>
  </div>);
  return (<div>
    <ul className="passes">{next.map(p => (<li className="pass" key={p.start}>
      <div><div className="pass-label">{p.start <= now ? <span className="pass-now">Visible now</span> : day(p.start)}</div><div className="pass-time">{timeIn(CONFIG.timeZone, new Date(p.start))}</div></div>
      <div className="pass-way"><div className="pass-path">{p.appears} <span aria-label="to">→</span> {p.leaves}</div><div className="pass-label">{length(p.end - p.start)}</div></div>
      <div className="pass-height"><div className="pass-label">Max height</div><div className="pass-degrees">{Math.round(p.maxElevation)}°</div></div>
    </li>))}</ul>
    <div className="pass-note">{CONFIG.city} time · 90° is straight up · needs a clear sky</div>
  </div>);
}
