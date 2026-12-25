import { CONFIG } from "../config.js";

const weatherCodes = {0:{icon:"☀️",label:"Clear sky"},1:{icon:"🌤",label:"Mainly clear"},2:{icon:"⛅",label:"Partly cloudy"},3:{icon:"☁️",label:"Overcast"},45:{icon:"🌫",label:"Fog"},48:{icon:"🌫",label:"Rime fog"},51:{icon:"🌦",label:"Light drizzle"},53:{icon:"🌦",label:"Drizzle"},55:{icon:"🌧",label:"Dense drizzle"},56:{icon:"🌧",label:"Freezing drizzle"},57:{icon:"🌧",label:"Dense freezing drizzle"},61:{icon:"🌧",label:"Slight rain"},63:{icon:"🌧",label:"Rain"},65:{icon:"🌧",label:"Heavy rain"},66:{icon:"🌧",label:"Freezing rain"},67:{icon:"🌧",label:"Heavy freezing rain"},71:{icon:"🌨",label:"Slight snow"},73:{icon:"🌨",label:"Snow"},75:{icon:"❄️",label:"Heavy snow"},77:{icon:"🌨",label:"Snow grains"},80:{icon:"🌦",label:"Rain showers"},81:{icon:"🌧",label:"Heavy showers"},82:{icon:"🌧",label:"Violent showers"},85:{icon:"🌨",label:"Snow showers"},86:{icon:"❄️",label:"Heavy snow showers"},95:{icon:"⛈",label:"Thunderstorm"},96:{icon:"⛈",label:"Thunderstorm, hail"},99:{icon:"⛈",label:"Thunderstorm, heavy hail"}};

export const loadWeather = async getJson => {
  const d = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${CONFIG.lat}&longitude=${CONFIG.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,apparent_temperature&hourly=temperature_2m,weather_code&timezone=auto&forecast_hours=12`);
  if (!d.current) throw new Error("Weather: no current conditions");
  // Times are already local to the city, for example "2026-12-25T22:00".
  return { ...d.current, hourly: (d.hourly?.time || []).map((t, i) => ({ hour: t.slice(11, 13), temp: Math.round(d.hourly.temperature_2m[i]), code: d.hourly.weather_code[i] })) };
};
export function WeatherBody({ data }) {
  const wc = weatherCodes[data.weather_code] || { icon: "🌍", label: "Unknown" };
  const temps = data.hourly.map(h => h.temp), min = Math.min(...temps) - 2, max = Math.max(...temps) + 2;
  return (<div><div className="weather-main"><span className="weather-icon">{wc.icon}</span><div><div className="weather-temp">{Math.round(data.temperature_2m)}°C</div><div className="weather-desc">{wc.label} · Feels {Math.round(data.apparent_temperature)}°C</div></div></div>
    <div className="weather-stats"><div><div className="stat-label">Humidity</div><div><span className="stat-value" style={{color:"#38bdf8",fontSize:20}}>{data.relative_humidity_2m}</span><span className="stat-unit">%</span></div></div><div><div className="stat-label">Wind</div><div><span className="stat-value" style={{color:"#f59e42",fontSize:20}}>{data.wind_speed_10m}</span><span className="stat-unit">km/h</span></div></div></div>
    {data.hourly.length > 0 && (<div><div className="stat-label" style={{marginBottom:6}}>12h Forecast</div><div className="hourly-chart">{data.hourly.map((h, i) => (
      <div className="hourly-bar-wrap" key={i}><div className="hourly-icon">{(weatherCodes[h.code] || { icon: "🌍" }).icon}</div><div className="hourly-temp">{h.temp}°</div><div className="hourly-track"><div className="hourly-bar" style={{height:`${((h.temp - min) / (max - min)) * 100}%`}}/></div><div className="hourly-time">{h.hour}</div></div>))}</div></div>)}
  </div>);
}
