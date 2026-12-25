import { useEffect, useState } from "react";
import { CONFIG, MINUTE } from "../config.js";
import { dayIn, timeIn } from "../lib/time.js";

export const loadSun = async getJson => {
  const d = await getJson(`https://api.sunrise-sunset.org/json?lat=${CONFIG.lat}&lng=${CONFIG.lon}&formatted=0&date=${dayIn(CONFIG.timeZone)}`);
  if (d.status !== "OK" || !d.results) throw new Error("Sun: no results");
  return d.results;
};
export function SunBody({ data }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), MINUTE); return () => clearInterval(iv); }, []);
  const time = iso => timeIn(CONFIG.timeZone, new Date(iso));
  const rise = new Date(data.sunrise).getTime(), set = new Date(data.sunset).getTime();
  const progress = Math.min(100, Math.max(0, ((now - rise) / (set - rise)) * 100));
  const minutes = Math.floor(Number(data.day_length) / 60);
  return (<div>
    <div className="sun-times">
      <div className="sun-time"><div className="sun-time-val" style={{color:'#f59e42'}}>🌅 {time(data.sunrise)}</div><div className="sun-time-label">Sunrise</div></div>
      <div className="sun-time"><div className="sun-time-val" style={{color:'#fbbf24'}}>☀️ {time(data.solar_noon)}</div><div className="sun-time-label">Solar Noon</div></div>
      <div className="sun-time"><div className="sun-time-val" style={{color:'#ff6b35'}}>🌇 {time(data.sunset)}</div><div className="sun-time-label">Sunset</div></div>
    </div>
    <div className="sun-bar"><div className="sun-bar-fill" style={{width:'100%'}}/><div className="sun-bar-now" style={{left:`${progress}%`}}/></div>
    <div style={{display:'flex',justifyContent:'space-between',fontSize:8,color:'#7d8a99',letterSpacing:1}}>
      <span>SUNRISE</span><span>SOLAR NOON</span><span>SUNSET</span>
    </div>
    <div className="sun-info">
      <div className="sun-info-item"><div className="sun-info-val">{Math.floor(minutes / 60)}h {minutes % 60}m</div><div className="sun-info-label">Day Length</div></div>
      <div className="sun-info-item"><div className="sun-info-val">{time(data.civil_twilight_begin)}</div><div className="sun-info-label">Dawn</div></div>
      <div className="sun-info-item"><div className="sun-info-val">{time(data.civil_twilight_end)}</div><div className="sun-info-label">Dusk</div></div>
    </div>
  </div>);
}
