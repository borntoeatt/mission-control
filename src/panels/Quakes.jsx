import { WorldMap } from "../components/WorldMap.jsx";
import { toX, toY } from "../lib/map.js";
import { ago } from "../lib/time.js";

export const loadQuakes = async getJson => {
  const d = await getJson("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson");
  if (!Array.isArray(d.features)) throw new Error("Quakes: no list");
  return d.features.filter(f => Number.isFinite(f.properties.mag)).slice(0, 8)
    .map(f => ({ mag: f.properties.mag, place: f.properties.place, time: f.properties.time, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }));
};
const magColor = m => m >= 6 ? '#ef4444' : m >= 4.5 ? '#f59e42' : m >= 3 ? '#eab308' : '#22c55e';
export function QuakesBody({ data: quakes }) {
  return (<div><div style={{marginBottom:10}}><WorldMap aria-label="World map with the latest earthquakes">
    {quakes.map((q,i)=>(<g key={i}><circle cx={toX(q.lon)} cy={toY(q.lat)} r={Math.max(q.mag*3,4)} fill={magColor(q.mag)} opacity="0.2" style={{animation:'pulse 2s infinite'}}/><circle cx={toX(q.lon)} cy={toY(q.lat)} r={Math.max(q.mag*1.2,2)} fill={magColor(q.mag)} opacity="0.8"/></g>))}
  </WorldMap></div>
  {quakes.length === 0 && <div className="card-message">No earthquakes of M2.5 or more in the last 24 hours</div>}
  {quakes.slice(0,5).map((q,i)=>(<div className="quake-row" key={i}><div className="quake-mag" style={{color:magColor(q.mag)}}>{q.mag.toFixed(1)}</div><div className="quake-place">{q.place}</div><div className="quake-time">{ago(q.time)}</div></div>))}
  </div>);
}
