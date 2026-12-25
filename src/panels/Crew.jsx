export const loadCrew = async getJson => {
  const d = await getJson("https://raw.githubusercontent.com/corquaid/international-space-station-APIs/main/JSON/people-in-space.json");
  if (!d.people?.length) throw new Error("Crew: empty list");
  return d.people.map(p => ({ name: p.name, craft: p.iss ? "ISS" : p.spacecraft }));
};
export function CrewBody({ data }) {
  return (<div>
    <div className="astro-count">{data.length}</div>
    <div className="astro-label">ASTRONAUTS IN ORBIT</div>
    <div className="astro-list">{data.map((p,i)=>(<div className="astro-row" key={i}><span className="astro-name">👨‍🚀 {p.name}</span><span className="astro-craft">{p.craft}</span></div>))}</div>
  </div>);
}
