// Formatting helpers. "Today" is the seed date so the prototype stays consistent.
import meta from "../data/meta.json";

export const TODAY = new Date(meta.today + "T00:00:00");
export const TODAY_ISO = meta.today;

export function daysSince(iso: string): number {
  return Math.round((TODAY.getTime() - new Date(iso + "T00:00:00").getTime()) / 86400000);
}
export function daysUntil(iso: string): number { return -daysSince(iso); }

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function fmtDateShort(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.getFullYear() === TODAY.getFullYear() ? `${d.getDate()} ${MONTHS[d.getMonth()]}` : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export function fmtDate(iso: string): string { const d = new Date(iso + "T00:00:00"); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
export function monthLabel(offset: number): string { const d = new Date(TODAY); d.setMonth(d.getMonth() + offset); return `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`; }

/** Indian digit grouping: 1,23,456. */
export function fmtNum(n: number, digits = 0): string {
  return n.toLocaleString("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}
export function fmtInr(n: number): string {
  if (n >= 1e7) return `₹${fmtNum(n / 1e7, 2)} crore`;
  if (n >= 1e5) return `₹${fmtNum(n / 1e5, 2)} lakh`;
  return `₹${fmtNum(n)}`;
}
export const pct = (x: number, digits = 0) => `${fmtNum(x * 100, digits)}%`;
export const round1 = (x: number) => Math.round(x * 10) / 10;

/** Relative day text: "in 5 days", "12 days ago", "today". Pass `t` to localise. */
export function relDays(iso: string, t?: (k: string, v?: Record<string, string | number>) => string): string {
  const d = daysUntil(iso);
  const tr = t ?? ((k: string, v?: Record<string, string | number>) => ({ "rel.today": "today", "rel.tomorrow": "tomorrow", "rel.yesterday": "yesterday", "rel.in": `in ${v?.n} days`, "rel.ago": `${v?.n} days ago` })[k]!);
  if (d === 0) return tr("rel.today");
  if (d === 1) return tr("rel.tomorrow");
  if (d > 0) return tr("rel.in", { n: d });
  return d === -1 ? tr("rel.yesterday") : tr("rel.ago", { n: -d });
}
