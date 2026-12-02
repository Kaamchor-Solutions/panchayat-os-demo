// Semicircle gauge with a target tick (OSR per household against ₹1,200).
import { cx } from "./ui";

export function Gauge({ value, max, target, label, size = 220, tone }: { value: number; max: number; target: number; label: string; size?: number; tone?: string }) {
  const pad = 36; const w = size + pad * 2; const h = size / 2 + 18; const r = size / 2 - 14; const cx0 = w / 2; const cy = size / 2 + 2;
  const ang = (v: number) => Math.PI * (1 - Math.max(0, Math.min(1, v / max)));
  const pt = (v: number, rr = r) => [cx0 + rr * Math.cos(ang(v)), cy - rr * Math.sin(ang(v))];
  const [x1, y1] = pt(value);
  const [tx1, ty1] = pt(target, r - 13); const [tx2, ty2] = pt(target, r + 13);
  const color = tone ?? (value >= target ? "var(--green)" : "var(--amber)");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ maxWidth: w }} role="img" aria-label={label} className={cx("block mx-auto")}>
      <path d={`M ${cx0 - r} ${cy} A ${r} ${r} 0 0 1 ${cx0 + r} ${cy}`} fill="none" strokeWidth={14} strokeLinecap="round" style={{ stroke: "var(--track)" }} />
      {value > 0 && <path d={`M ${cx0 - r} ${cy} A ${r} ${r} 0 0 1 ${x1} ${y1}`} fill="none" strokeWidth={14} strokeLinecap="round" style={{ stroke: color, transition: "d .5s" }} />}
      <line x1={tx1} y1={ty1} x2={tx2} y2={ty2} strokeWidth={2.5} style={{ stroke: "var(--ink)" }} />
      <text x={tx2} y={ty2 - 4} textAnchor={target / max > 0.5 ? "start" : "end"} fontSize={11} style={{ fill: "var(--muted)" }}>₹{target.toLocaleString("en-IN")}</text>
    </svg>
  );
}
