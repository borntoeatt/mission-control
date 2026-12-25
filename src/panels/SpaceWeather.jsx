import { CONFIG, HOUR } from "../config.js";
import { ago, dayIn } from "../lib/time.js";

const SPACE_WEATHER = [
  { path: "FLR", label: "Solar flares", keep: 3, map: f => ({ type: 'SOLAR FLARE', time: f.beginTime, detail: `Class ${f.classType || 'N/A'}`, icon: '☀️' }) },
  { path: "GST", label: "Geomagnetic storms", keep: 2, map: s => ({ type: 'GEOMAGNETIC STORM', time: s.startTime, detail: `Kp Index: ${s.allKpIndex?.length ? Math.max(...s.allKpIndex.map(k => k.kpIndex)) : 'N/A'}`, icon: '🌊' }) },
  { path: "CME", label: "Coronal mass ejections", keep: 2, map: c => ({ type: 'CORONAL MASS EJECTION', time: c.startTime, detail: c.note?.slice(0, 80) || 'Detected', icon: '💫' }) },
];
export const loadSpaceWeather = async getJson => {
  const start = dayIn("UTC", new Date(Date.now() - 7 * 24 * HOUR)), end = dayIn("UTC");
  const results = await Promise.allSettled(SPACE_WEATHER.map(async s => {
    const list = await getJson(`https://api.nasa.gov/DONKI/${s.path}?startDate=${start}&endDate=${end}&api_key=${CONFIG.nasaKey}`);
    if (!Array.isArray(list)) throw new Error(`${s.path}: no list`);
    return list.slice(-s.keep).map(s.map);
  }));
  const failed = results.filter(r => r.status === "rejected");
  if (failed.length === results.length) throw failed[0].reason;
  return {
    events: results.flatMap(r => r.value || []).sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 5),
    missing: SPACE_WEATHER.filter((_, i) => results[i].status === "rejected").map(s => s.label),
  };
};
export function SpaceWeatherBody({ data: { events, missing } }) {
  return (<div>
    {events.map((e,i)=>(<div className="sw-event" key={i}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <span className="sw-type">{e.icon} {e.type}</span><span className="sw-time">{ago(e.time)}</span>
      </div><div className="sw-detail">{e.detail}</div>
    </div>))}
    {events.length === 0 && missing.length === 0 && <div className="sw-quiet">🛡️ ALL QUIET — No significant space weather events</div>}
    {missing.length > 0 && <div className="partial-note">⚠ No data for: {missing.join(", ")}</div>}
  </div>);
}
