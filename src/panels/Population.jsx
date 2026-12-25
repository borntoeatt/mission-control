import { useEffect, useState } from "react";
import { Card } from "../components/Card.jsx";
import { CONFIG } from "../config.js";

export function PopulationCard() {
  const { base, at, perSecond } = CONFIG.population;
  const estimate = () => Math.floor(base + ((Date.now() - at) / 1000) * perSecond);
  const [pop, setPop] = useState(estimate);
  useEffect(() => { const iv = setInterval(() => setPop(estimate()), 500); return () => clearInterval(iv); }, []);
  return (<Card title="World Population — Estimate">
    <div className="pop-number">{pop.toLocaleString('en-US')}</div>
    <div className="pop-rate"><div className="pop-stat"><div className="pop-stat-val" style={{color:'#22c55e'}}>+{perSecond}/s</div><div className="pop-stat-label">Net Growth</div></div><div className="pop-stat"><div className="pop-stat-val" style={{color:'#38bdf8'}}>~385k</div><div className="pop-stat-label">Births a Day</div></div><div className="pop-stat"><div className="pop-stat-val" style={{color:'#f59e42'}}>~165k</div><div className="pop-stat-label">Deaths a Day</div></div></div>
  </Card>);
}
