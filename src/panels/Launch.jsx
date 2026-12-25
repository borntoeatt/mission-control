import { useEffect, useState } from "react";
import { fmt } from "../lib/time.js";

export const loadLaunch = async getJson => {
  // lsp__name filters by launch provider. The API silently ignores filters it does not know.
  const d = await getJson("https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=5&lsp__name=SpaceX");
  // The "upcoming" list still holds launches that have just flown.
  const l = d.results?.find(r => new Date(r.net) > Date.now()) || d.results?.[0];
  if (!l) throw new Error("Launch: empty list");
  return { name: l.name, net: l.net, pad: l.pad?.name || 'TBD', rocket: l.rocket?.configuration?.name || 'Unknown rocket', confirmed: l.status?.abbrev === "Go" };
};
export function LaunchBody({ data: launch }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, []);
  const left = Math.floor((new Date(launch.net) - now) / 1000);
  const units = [["Days", Math.floor(left / 86400)], ["Hours", Math.floor(left / 3600) % 24], ["Min", Math.floor(left / 60) % 60], ["Sec", left % 60]];
  return (<div><div className="launch-rocket">🚀</div><div className="launch-name">{launch.name}</div><div className="launch-detail">{launch.rocket} · {launch.pad}</div>
    {left <= 0 ? <div style={{textAlign:'center',color:'#22c55e',fontFamily:'Orbitron',fontSize:14,marginTop:12}}>LAUNCH TIME REACHED</div>
      : <div className="launch-countdown">{units.map(([label, n]) => <div className="launch-unit" key={label}><div className="launch-num">{fmt(n)}</div><div className="launch-label">{label}</div></div>)}</div>}
    {left > 0 && !launch.confirmed && <div className="launch-detail">Date not confirmed</div>}
  </div>);
}
