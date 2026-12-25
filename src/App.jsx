import { useEffect, useRef, useState } from "react";
import { version } from "../package.json";
import { CONFIG } from "./config.js";
import { FeedCard, FeedContext } from "./components/Card.jsx";
import { FullScreenButton } from "./components/FullScreenButton.jsx";
import { WeatherBody, loadWeather } from "./panels/Weather.jsx";
import { WorldClock } from "./panels/WorldClock.jsx";
import { IssBody, loadIss } from "./panels/Iss.jsx";
import { CrewBody, loadCrew } from "./panels/Crew.jsx";
import { QuakesBody, loadQuakes } from "./panels/Quakes.jsx";
import { SpaceWeatherBody, loadSpaceWeather } from "./panels/SpaceWeather.jsx";
import { LaunchBody, loadLaunch } from "./panels/Launch.jsx";
import { SunBody, loadSun } from "./panels/Sun.jsx";
import { NeoBody, loadNeo } from "./panels/Neo.jsx";
import { IssPassesBody, loadIssPasses } from "./panels/IssPasses.jsx";
import { AuroraBody, loadAurora } from "./panels/Aurora.jsx";
import { SpaceFactCard } from "./panels/SpaceFact.jsx";
import { ApodBody, loadApod } from "./panels/Apod.jsx";

const BOOT_LINES = [
  {text:`[SYS] Initializing Mission Control v${version} ...`,type:"normal"},
  {text:"[NET] Open-Meteo Weather",type:"ok"},
  {text:"[SAT] ISS Orbital Tracking",type:"ok"},
  {text:"[SAT] ISS Passes Over Sofia",type:"ok"},
  {text:"[SAT] Crew Manifest",type:"ok"},
  {text:"[SOL] Solar Position",type:"ok"},
  {text:"[GEO] USGS Seismic Feed",type:"ok"},
  {text:"[SPC] SpaceX Launch Schedule",type:"ok"},
  {text:"[NEO] Near-Earth Object Watch",type:"ok"},
  {text:"[SOL] NASA DONKI Space Weather",type:"ok"},
  {text:"[SOL] NOAA Aurora Forecast",type:"ok"},
  {text:"[IMG] NASA APOD",type:"ok"},
  {text:"[SYS] Opening feeds. Welcome, operator.",type:"welcome"},
];

function HeaderStatus({ feeds }) {
  const all = Object.values(feeds), count = s => all.filter(x => x === s).length;
  const loading = count("LOADING"), stale = count("STALE"), err = count("ERR");
  const healthy = loading + stale + err === 0;
  const parts = [`${count("LIVE")}/${all.length} FEEDS LIVE`, loading && `${loading} LOADING`, stale && `${stale} STALE`, err && `${err} FAILED`].filter(Boolean);
  return <div className={`header-status ${healthy ? "" : "degraded"}`}><span className={`blink-dot ${healthy ? "blink-green" : "blink-orange"}`}/>{parts.join(" · ")}</div>;
}

export function App() {
  const [bootDone,setBoot]=useState(false);const [bootLines,setBootLines]=useState([]);const idxRef=useRef(0);
  const [feeds, setFeeds] = useState({});
  const report = useRef((name, status) => setFeeds(f => ({ ...f, [name]: status }))).current;
  useEffect(()=>{idxRef.current=0;setBootLines([]);const iv=setInterval(()=>{if(idxRef.current<BOOT_LINES.length){const l=BOOT_LINES[idxRef.current];idxRef.current++;setBootLines(p=>[...p,l]);}else{clearInterval(iv);setTimeout(()=>setBoot(true),400);}},110);return()=>clearInterval(iv);},[]);

  if(!bootDone)return(<div className="boot-screen"><div style={{maxWidth:540}}>{bootLines.map((l,i)=><div key={i} className={`boot-line ${l.type}`}>{l.text}</div>)}</div></div>);

  const { refresh, city } = CONFIG;
  return (<FeedContext.Provider value={report}><div className="dashboard">
    <div className="header"><div><div className="header-title">MISSION CONTROL</div><div className="header-sub">SPACE OPS DASHBOARD · v{version}</div></div>
      <div className="header-side"><HeaderStatus feeds={feeds}/><FullScreenButton/></div></div>
    <div className="grid">
      <FeedCard title={`Weather — ${city}`} className="span-2" load={loadWeather} refreshMs={refresh.weather} Body={WeatherBody}/>
      <WorldClock />
      <FeedCard title="ISS Live Tracker" className="span-2" load={loadIss} refreshMs={refresh.iss} Body={IssBody}/>
      <FeedCard title="Humans in Space" load={loadCrew} refreshMs={refresh.crew} Body={CrewBody}/>
      <FeedCard title="Seismic Activity — 24h (M2.5+)" className="span-2" load={loadQuakes} refreshMs={refresh.quakes} Body={QuakesBody}/>
      <FeedCard title="Space Weather — 7 Days" load={loadSpaceWeather} refreshMs={refresh.nasa} Body={SpaceWeatherBody}/>
      <FeedCard title="Next SpaceX Launch" load={loadLaunch} refreshMs={refresh.launch} Body={LaunchBody}/>
      <FeedCard title={`Solar Times — ${city}`} load={loadSun} refreshMs={refresh.sun} Body={SunBody}/>
      <FeedCard title="Near-Earth Objects — Today" load={loadNeo} refreshMs={refresh.nasa} Body={NeoBody}/>
      <FeedCard title={`ISS Passes — ${city}`} load={loadIssPasses} refreshMs={refresh.passes} Body={IssPassesBody}/>
      <FeedCard title="Aurora Forecast" load={loadAurora} refreshMs={refresh.aurora} Body={AuroraBody}/>
      <SpaceFactCard />
      <FeedCard title="NASA — Astronomy Picture of the Day" className="span-3" load={loadApod} refreshMs={refresh.nasa} Body={ApodBody}/>
    </div>
    <div className="footer">OPEN-METEO · NASA · USGS · NOAA SWPC · WHERETHEISS · SPACEDEVS · CORQUAID ISS APIs · SUNRISE-SUNSET · ALL FREE APIs</div>
  </div></FeedContext.Provider>);
}
