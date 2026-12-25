import { useEffect, useState } from "react";
import { CONFIG } from "../config.js";
import { WorldMap } from "../components/WorldMap.jsx";
import { toX, toY, trailSegments } from "../lib/map.js";

export const loadIss = async getJson => {
  const d = await getJson("https://api.wheretheiss.at/v1/satellites/25544");
  if (![d.latitude, d.longitude, d.altitude, d.velocity].every(Number.isFinite)) throw new Error("ISS: no position");
  return { lat: d.latitude, lon: d.longitude, alt: d.altitude, vel: d.velocity, vis: d.visibility };
};

export function IssBody({ data: pos }) {
  const [trail, setTrail] = useState([]);
  useEffect(() => { setTrail(t => [...t.slice(-30), pos]); }, [pos]);
  return (<div><WorldMap aria-label="World map with the current position of the ISS">
      {trailSegments(trail).map((seg, i) => <polyline key={i} points={seg.map(p => `${toX(p.lon)},${toY(p.lat)}`).join(' ')} fill="none" stroke="#ff3c3c" strokeWidth="1.5" opacity="0.7"/>)}
      <circle cx={toX(pos.lon)} cy={toY(pos.lat)} r="10" fill="#ff3c3c" opacity="0.15" style={{animation:'pulse 2s infinite'}}/>
      <circle cx={toX(pos.lon)} cy={toY(pos.lat)} r="4" fill="#ff3c3c" style={{animation:'issGlow 2s infinite'}}/>
      <text x={toX(pos.lon)+10} y={toY(pos.lat)-8} fill="#ff6b6b" fontSize="9" fontFamily="Orbitron">ISS</text>
      <circle cx={toX(CONFIG.lon)} cy={toY(CONFIG.lat)} r="3" fill="#00ffc8" opacity="0.8"/>
      <text x={toX(CONFIG.lon)+6} y={toY(CONFIG.lat)+3} fill="#00ffc8" fontSize="8" fontFamily="Share Tech Mono">{CONFIG.city.toUpperCase()}</text>
    </WorldMap>
    <div className="iss-info">
      <div><div className="stat-label">Lat</div><div style={{color:'#ff6b6b',fontSize:14,fontFamily:'Orbitron'}}>{pos.lat.toFixed(4)}°</div></div>
      <div><div className="stat-label">Lon</div><div style={{color:'#ff6b6b',fontSize:14,fontFamily:'Orbitron'}}>{pos.lon.toFixed(4)}°</div></div>
      <div><div className="stat-label">Alt</div><div style={{color:'#8892a4',fontSize:14,fontFamily:'Orbitron'}}>{pos.alt.toFixed(1)} km</div></div>
      <div><div className="stat-label">Speed</div><div style={{color:'#8892a4',fontSize:14,fontFamily:'Orbitron'}}>{pos.vel.toFixed(0)} km/h</div></div>
      <div><div className="stat-label">Vis</div><div style={{color:pos.vis==='daylight'?'#f59e42':'#38bdf8',fontSize:14,fontFamily:'Orbitron'}}>{pos.vis||'N/A'}</div></div>
    </div></div>);
}
