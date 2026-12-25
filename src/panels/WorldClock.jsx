import { useEffect, useState } from "react";
import { Card } from "../components/Card.jsx";
import { timeIn } from "../lib/time.js";

const clockZones = [{label:"SOFIA",tz:"Europe/Sofia"},{label:"UTC",tz:"UTC"},{label:"NEW YORK",tz:"America/New_York"},{label:"TOKYO",tz:"Asia/Tokyo"}];

export function WorldClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i); }, []);
  return (<Card title="World Clock"><div className="clocks">{clockZones.map(z => (<div key={z.label}><div className="clock-label">{z.label}</div><div className={`clock-time ${z.label === "SOFIA" ? "primary" : ""}`}>{timeIn(z.tz, now, true)}</div></div>))}</div></Card>);
}
