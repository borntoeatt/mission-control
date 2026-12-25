import { CONFIG } from "../config.js";

export const loadApod = async getJson => {
  const d = await getJson(`https://api.nasa.gov/planetary/apod?api_key=${CONFIG.nasaKey}`);
  if (!d.title) throw new Error("APOD: no picture");
  return d;
};
export function ApodBody({ data: apod }) {
  const frame = { width: 200, height: 140, border: "1px solid #1a2332", borderRadius: 4, flexShrink: 0 };
  const media = !apod.url ? null
    : apod.media_type === "image" ? <img src={apod.url} alt={apod.title} className="apod-img"/>
    : /\.(mp4|webm)$/i.test(apod.url) ? <video src={apod.url} controls style={frame}/>
    : <iframe src={apod.url} title={apod.title} style={frame} allowFullScreen/>;
  return (<div className="apod-content">{media}
    <div style={{minWidth:0}}><div className="apod-title">{apod.title}</div><div className="apod-date">{apod.date}</div><div className="apod-desc">{apod.explanation?.slice(0,350)}…</div></div>
  </div>);
}
