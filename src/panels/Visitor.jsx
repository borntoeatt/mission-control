import { useEffect, useState } from "react";
import { Card } from "../components/Card.jsx";

export function VisitorCard() {
  const [count,setCount]=useState(null);
  useEffect(()=>{
    try {
      let n=parseInt(localStorage.getItem('mc_vc')||'0');const today=new Date().toDateString();
      if(localStorage.getItem('mc_lv')!==today){n++;localStorage.setItem('mc_vc',n);localStorage.setItem('mc_lv',today);}
      setCount(n);
    } catch { /* storage is blocked in this browser */ }
  },[]);
  return (<Card title="Visitor Log"><div className="visitor-count">{count!==null?count.toLocaleString():'--'}</div><div className="visitor-sub">DAYS VISITED FROM THIS BROWSER</div></Card>);
}
