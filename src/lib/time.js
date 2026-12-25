import { MINUTE } from "../config.js";

export const fmt = n => (n < 10 ? `0${n}` : `${n}`);
export const timeIn = (tz, date, seconds) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23", ...(seconds && { second: "2-digit" }) }).format(date);
export const dayIn = (tz, date = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
export const ago = t => { const m = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / MINUTE)); return m < 60 ? `${m}m ago` : m < 48 * 60 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
