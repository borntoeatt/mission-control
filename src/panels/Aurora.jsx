import { useState } from "react";
import { CONFIG } from "../config.js";
import { timeIn } from "../lib/time.js";
import { parseKp, stormLevel, summarize, STEP } from "../lib/kp.js";
import { useNow } from "../lib/useNow.js";
import "./Aurora.css";

export const loadAurora = async getJson => {
  const rows = parseKp(await getJson("https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json"));
  if (!rows.some(r => r.at + STEP > Date.now())) throw new Error("Aurora: no Kp values for now or later");
  return rows;
};

const day = (time, options) => new Intl.DateTimeFormat("en-GB", { timeZone: CONFIG.timeZone, weekday: "short", ...options }).format(time);
const clock = time => timeIn(CONFIG.timeZone, new Date(time));
const span = at => `${day(at)} ${clock(at)}-${clock(at + STEP)}`;
const level = kp => (stormLevel(kp) ? `G${stormLevel(kp)} storm` : kp >= 4 ? "Unsettled" : "Quiet");

function verdict({ chance, chanceAt, needed }) {
  if (chance === "possible") return `Possible around ${day(chanceAt)} ${clock(chanceAt)}, low in the north, if the sky is dark and clear. Far from certain.`;
  if (chance === "daylight") return `Not likely: the storm peaks while the sky over ${CONFIG.city} is too bright.`;
  if (chance === "unlikely") return `Very unlikely. ${CONFIG.city} is far south: it takes about Kp ${needed}.`;
  return `No. ${CONFIG.city} is far south: it takes an extreme storm, about Kp ${needed}.`;
}

function KpChart({ steps, needed, peak }) {
  const [picked, setPicked] = useState(null);
  const step = steps.find(s => s.at === picked);
  const move = e => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const i = steps.findIndex(s => s.at === picked);
    setPicked(steps[i < 0 ? 0 : Math.min(steps.length - 1, Math.max(0, i + by))].at);
  };
  const summary = `Kp forecast in 3-hour steps.${peak ? ` Peak Kp ${peak.kp.toFixed(1)}, ${span(peak.at)}.` : ""} Use the left and right arrow keys to read each step.`;
  return (<div>
    <div className="kp-readout" aria-live="polite">{step ? `${span(step.at)} · ${step.kp === null ? "no value" : `Kp ${step.kp.toFixed(1)} · ${level(step.kp)}`}` : "Coming days, 3-hour steps"}</div>
    <div className="kp-chart" tabIndex={0} role="group" aria-label={summary} onKeyDown={move} onPointerLeave={() => setPicked(null)} onBlur={() => setPicked(null)}>
      <div className="kp-need" style={{ bottom: `${(needed / 9) * 100}%` }}><span>Kp {needed}</span></div>
      {steps.map(s => (<div key={s.at} className={`kp-slot ${s.at === picked ? "picked" : ""}`} onPointerEnter={() => setPicked(s.at)} onPointerDown={() => setPicked(s.at)}>
        {s.kp !== null && <div className={`kp-bar g${stormLevel(s.kp)}`} style={{ height: `${(s.kp / 9) * 100}%` }}/>}
      </div>))}
    </div>
    <div className="kp-days" aria-hidden="true">{steps.map((s, i) => {
      // The step in which a new Sofia day begins carries its name.
      const starts = i > 0 && day(s.at) !== day(s.at - STEP);
      return <div className="kp-day" key={s.at}>{starts && i < steps.length - 2 ? day(s.at) : i === 0 ? "Now" : ""}</div>;
    })}</div>
  </div>);
}

export function AuroraBody({ data }) {
  const now = useNow();
  const summary = summarize(data, now, CONFIG);
  const { current, peak, steps } = summary;
  return (<div>
    <div className="kp-top">
      <div><div className="kp-label">Kp now</div><div className="kp-value">{current ? current.kp.toFixed(1) : "--"}</div><div className="kp-label">{current ? level(current.kp) : "No value"}</div></div>
      {peak && <div className="kp-peak"><div className="kp-label">Forecast peak</div><div className="kp-value">{peak.kp.toFixed(1)}</div><div className="kp-label">{span(peak.at)}</div></div>}
    </div>
    <KpChart steps={steps} needed={summary.needed} peak={peak}/>
    <div className="kp-verdict"><span className="kp-question">Aurora from {CONFIG.city}?</span> {verdict(summary)}</div>
  </div>);
}
