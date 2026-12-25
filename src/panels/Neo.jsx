import { CONFIG } from "../config.js";
import { dayIn } from "../lib/time.js";

export const loadNeo = async getJson => {
  const today = dayIn("UTC");
  const d = await getJson(`https://api.nasa.gov/neo/rest/v1/feed?start_date=${today}&end_date=${today}&api_key=${CONFIG.nasaKey}`);
  if (!d.near_earth_objects) throw new Error("NEO: no list");
  return Object.values(d.near_earth_objects).flat().map(n => ({
    name: n.name.replace(/[()]/g, ''),
    diameter: Math.round((n.estimated_diameter.meters.estimated_diameter_min + n.estimated_diameter.meters.estimated_diameter_max) / 2),
    distance: parseFloat(n.close_approach_data[0]?.miss_distance?.lunar),
    hazardous: n.is_potentially_hazardous_asteroid,
  })).filter(n => Number.isFinite(n.distance)).sort((a, b) => a.distance - b.distance);
};
export function NeoBody({ data }) {
  const closest = data.slice(0, 6);
  return (<div>
    <div style={{fontSize:10,color:'#556',letterSpacing:1,marginBottom:8,textAlign:'center'}}>☄️ {data.length} ASTEROIDS PASSING NEAR EARTH{data.length > closest.length && ` · CLOSEST ${closest.length}`}</div>
    {closest.map((n,i)=>(<div className="neo-row" key={i}>
      <span className="neo-name">🪨 {n.name}</span>
      <span className="neo-size">{n.diameter}m</span>
      <span className="neo-dist">{n.distance.toFixed(1)} LD</span>
      <span className={`neo-hazard ${n.hazardous?'yes':'no'}`}>{n.hazardous?'HAZARD':'SAFE'}</span>
    </div>))}
  </div>);
}
