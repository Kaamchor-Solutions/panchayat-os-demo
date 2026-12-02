// Chart helpers. Colours come from CSS tokens at runtime so dark mode and
// wireframe mode apply to Recharts too (SVG attributes cannot read var()).
import { useEffect, useState } from "react";
import type { GradeCode } from "../types";
import { useApp } from "../state/app";
import { cx } from "./ui";
import { fmtNum } from "../lib/format";

export interface Tokens { [k: string]: string; wire: string }
const NAMES = ["green", "grade-b", "amber", "red", "blue", "brown", "muted", "line", "ink", "card", "track", "bg"];

export function useTokens(): Tokens {
  const { s } = useApp();
  const read = (): Tokens => {
    const cs = getComputedStyle(document.documentElement);
    const out: Tokens = { wire: s.wireframe ? "1" : "" };
    for (const n of NAMES) out[n] = cs.getPropertyValue(`--${n}`).trim() || "#888";
    return out;
  };
  const [tok, setTok] = useState<Tokens>(read);
  useEffect(() => {
    const id = requestAnimationFrame(() => setTok(read()));
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => setTok(read());
    mq.addEventListener("change", on);
    return () => { cancelAnimationFrame(id); mq.removeEventListener("change", on); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.theme, s.wireframe]);
  return tok;
}

export const GRADES_DESC: GradeCode[] = ["A+", "A", "B", "C", "D"];
export const GRADE_VAR: Record<GradeCode, string> = { "A+": "green", A: "green", B: "grade-b", C: "amber", D: "red" };

/** One horizontal stacked bar of grade counts, with labels. */
export function GradeStack({ counts, label, sub, highlight }: { counts: Record<GradeCode, number>; label: string; sub?: string; highlight?: boolean }) {
  const { s } = useApp();
  const total = GRADES_DESC.reduce((a, g) => a + counts[g], 0) || 1;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <span className={cx("text-sm", highlight ? "font-semibold" : "text-muted")}>{label}</span>
        {sub && <span className="text-xs text-muted">{sub}</span>}
      </div>
      <div className="flex h-8 w-full overflow-hidden rounded-sm2 gap-px bg-line" role="img"
        aria-label={`${label}: ${GRADES_DESC.map((g) => `${g} ${counts[g]}`).join(", ")}`}>
        {GRADES_DESC.filter((g) => counts[g] > 0).map((g) => {
          const w = (counts[g] / total) * 100;
          return (
            <div key={g} className={cx("relative flex items-center justify-center text-xs font-semibold transition-[width] duration-700", s.wireframe ? "bg-card text-ink" : g === "B" ? "text-on-grade-b" : "text-card")}
              style={{ width: `${w}%`, background: s.wireframe ? undefined : g === "C" ? "var(--amber-fill)" : `var(--${GRADE_VAR[g]})`, outline: s.wireframe ? "1px solid var(--muted)" : undefined }}
              title={`${g}: ${fmtNum(counts[g])}`}>
              {w > 7 && <span className="tabular truncate px-1">{g} {fmtNum(counts[g])}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GradeLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {(["A", "B", "C", "D"] as GradeCode[]).map((g) => (
        <span key={g} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: `var(--${GRADE_VAR[g]})` }} />{g === "A" ? "A+ and A" : g}</span>
      ))}
    </div>
  );
}

/** Colour for an average score on the district map and heatmap (bands: 64, 58, 52). */
export const SCORE_BANDS = [{ min: 64, label: "64 and above" }, { min: 58, label: "58 to 64" }, { min: 52, label: "52 to 58" }, { min: 0, label: "Below 52" }];
export function scoreFill(v: number): { bg: string; fg: string } {
  if (v >= 64) return { bg: "var(--green)", fg: "var(--card)" };
  if (v >= 58) return { bg: "var(--grade-b)", fg: "var(--on-grade-b)" };
  if (v >= 52) return { bg: "var(--amber-soft)", fg: "var(--amber-ink)" };
  return { bg: "var(--amber-fill)", fg: "var(--card)" };
}
