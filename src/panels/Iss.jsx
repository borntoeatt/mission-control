import { useEffect, useState } from "react";
import { CONFIG } from "../config.js";
import { toX, toY, trailSegments } from "../lib/map.js";

export const loadIss = async getJson => {
  const d = await getJson("https://api.wheretheiss.at/v1/satellites/25544");
  if (![d.latitude, d.longitude, d.altitude, d.velocity].every(Number.isFinite)) throw new Error("ISS: no position");
  return { lat: d.latitude, lon: d.longitude, alt: d.altitude, vel: d.velocity, vis: d.visibility };
};

export function IssBody({ data: pos }) {
  const [trail, setTrail] = useState([]);
  useEffect(() => { setTrail(t => [...t.slice(-30), pos]); }, [pos]);
  return (<div><div style={{borderRadius:4,overflow:'hidden'}}><svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg" style={{background:'#080c12',display:'block'}}>
      {[...Array(7)].map((_,i)=><line key={`h${i}`} x1="0" y1={i*66.6} x2="800" y2={i*66.6} stroke="#111822" strokeWidth="0.5"/>)}
      {[...Array(9)].map((_,i)=><line key={`v${i}`} x1={i*100} y1="0" x2={i*100} y2="400" stroke="#111822" strokeWidth="0.5"/>)}
      <line x1="0" y1="200" x2="800" y2="200" stroke="#1a2332" strokeWidth="1" strokeDasharray="4,4"/>
      <line x1="400" y1="0" x2="400" y2="400" stroke="#1a2332" strokeWidth="1" strokeDasharray="4,4"/>
      <text x="160" y="140" fill="#1a2332" fontSize="10" fontFamily="Share Tech Mono">N.AMERICA</text>
      <text x="360" y="130" fill="#1a2332" fontSize="10" fontFamily="Share Tech Mono">EUROPE</text>
      <text x="360" y="200" fill="#1a2332" fontSize="10" fontFamily="Share Tech Mono">AFRICA</text>
      <text x="550" y="160" fill="#1a2332" fontSize="10" fontFamily="Share Tech Mono">ASIA</text>
      <text x="600" y="280" fill="#1a2332" fontSize="10" fontFamily="Share Tech Mono">OCEANIA</text>
      <text x="240" y="300" fill="#1a2332" fontSize="10" fontFamily="Share Tech Mono">S.AMERICA</text>
      {trailSegments(trail).map((seg, i) => <polyline key={i} points={seg.map(p => `${toX(p.lon)},${toY(p.lat)}`).join(' ')} fill="none" stroke="#ff3c3c" strokeWidth="1.5" opacity="0.4"/>)}
      <circle cx={toX(pos.lon)} cy={toY(pos.lat)} r="10" fill="#ff3c3c" opacity="0.15" style={{animation:'pulse 2s infinite'}}/>
      <circle cx={toX(pos.lon)} cy={toY(pos.lat)} r="4" fill="#ff3c3c" style={{animation:'issGlow 2s infinite'}}/>
      <text x={toX(pos.lon)+10} y={toY(pos.lat)-8} fill="#ff6b6b" fontSize="9" fontFamily="Orbitron">ISS</text>
      <circle cx={toX(CONFIG.lon)} cy={toY(CONFIG.lat)} r="3" fill="#00ffc8" opacity="0.8"/>
      <text x={toX(CONFIG.lon)+6} y={toY(CONFIG.lat)+3} fill="#00ffc855" fontSize="8" fontFamily="Share Tech Mono">{CONFIG.city.toUpperCase()}</text>
    </svg></div>
    <div className="iss-info">
      <div><div className="stat-label">Lat</div><div style={{color:'#ff6b6b',fontSize:14,fontFamily:'Orbitron'}}>{pos.lat.toFixed(4)}°</div></div>
      <div><div className="stat-label">Lon</div><div style={{color:'#ff6b6b',fontSize:14,fontFamily:'Orbitron'}}>{pos.lon.toFixed(4)}°</div></div>
      <div><div className="stat-label">Alt</div><div style={{color:'#8892a4',fontSize:14,fontFamily:'Orbitron'}}>{pos.alt.toFixed(1)} km</div></div>
      <div><div className="stat-label">Speed</div><div style={{color:'#8892a4',fontSize:14,fontFamily:'Orbitron'}}>{pos.vel.toFixed(0)} km/h</div></div>
      <div><div className="stat-label">Vis</div><div style={{color:pos.vis==='daylight'?'#f59e42':'#38bdf8',fontSize:14,fontFamily:'Orbitron'}}>{pos.vis||'N/A'}</div></div>
    </div></div>);
}
