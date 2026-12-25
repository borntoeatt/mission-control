import { Component, createContext, useContext, useEffect, useState } from "react";
import { useApi } from "../lib/api.js";
import { ago } from "../lib/time.js";

// Feed panels report their status here, so the header can show the real total.
export const FeedContext = createContext(() => {});

// Contains a crash to the panel it happened in. New data gets a new chance.
export class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e) { console.error("Panel crashed:", e); this.props.onCrash?.(true); }
  componentDidUpdate(prev) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) { this.setState({ failed: false }); this.props.onCrash?.(false); }
  }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const STATUS_STYLE = { LIVE: ["live", "blink-green"], STALE: ["stale", "blink-orange"], ERR: ["err", "blink-red"], LOADING: ["loading", "blink-orange"] };

export function Card({ title, status, note, children, className = "" }) {
  const [textClass, dotClass] = STATUS_STYLE[status] || [];
  return (<div className={`card ${className}`}><div className="card-header"><span className="card-title">{title}</span>
    {status && <span className={`card-status ${textClass}`}><span className={`blink-dot ${dotClass}`}/>{status === "LOADING" ? "..." : status}{note && ` · ${note}`}</span>}</div>
    <Boundary fallback={<div className="card-message">⚠ This panel failed</div>}>{children}</Boundary></div>);
}

// A card fed by an API. `Body` renders the loaded data.
export function FeedCard({ title, className, load, refreshMs, Body }) {
  const { data, updatedAt, status: feedStatus } = useApi(load, refreshMs);
  const [crashed, setCrashed] = useState(false);
  const status = crashed ? "ERR" : feedStatus;
  const report = useContext(FeedContext);
  useEffect(() => { report(title, status); }, [status]);
  return (<Card title={title} status={status} className={className} note={status === "STALE" ? ago(updatedAt) : null}>
    {data ? <Boundary resetKey={updatedAt} onCrash={setCrashed} fallback={<div className="card-message">⚠ This panel failed</div>}><Body data={data}/></Boundary>
      : <div className="card-message">{status === "ERR" ? "⚠ No data from the source, retrying" : "Loading..."}</div>}</Card>);
}
