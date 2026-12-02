// Shared officer-view panels: projection, tile map, freshness strip, heatmap, league table.
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { GradeCode, PanchayatLite, Regime } from "../types";
import { DEFAULT_PARAMS, type Policy, type PortfolioParams } from "../engine/pai";
import { districts, themes } from "../data";
import { COMPLIANCE_KEYS, districtRows, freshnessShares, portfolio, type ComplianceKey } from "../data/stats";
import { useApp } from "../state/app";
import { monthLabel, fmtNum, pct } from "../lib/format";
import { GRADES_DESC, GRADE_VAR, GradeStack, SCORE_BANDS, scoreFill, useTokens } from "./charts";
import { Card, ChartSummary, Chip, Honest, ScoringInfo, Segmented, Why, cx } from "./ui";

// ---------------------------------------------------------------- projection
export function useProjectionParams() {
  const [p, setP] = useState<PortfolioParams>(DEFAULT_PARAMS);
  return [p, setP] as const;
}

export function ProjectionPanel({ units, cacheKey, params, setParams, baselineCounts, title }: {
  units: PanchayatLite[]; cacheKey: string; params: PortfolioParams; setParams: (p: PortfolioParams) => void;
  baselineCounts: Record<GradeCode, number>; title?: string;
}) {
  const { t, s } = useApp(); const tok = useTokens();
  const r = useMemo(() => portfolio(units, cacheKey, params), [units, cacheKey, params]);
  const data = r.byMonth.map((c, m) => ({ m: m === 0 ? "Today" : monthLabel(m), ...c, A: c.A + c["A+"] }));
  const end = r.byMonth[params.months];
  const wire = !!tok.wire;
  const fillFor = (g: GradeCode) => (wire ? "transparent" : tok[GRADE_VAR[g]]);
  const set = (k: keyof PortfolioParams, v: number | string) => setParams({ ...params, [k]: v });
  return (
    <Card id="panel-projection" title={<span className="inline-flex items-center gap-2">{title ?? t("state.projection")} <Honest kind="illustrative">{t("state.illustrativeProjection")}</Honest></span>}
      sub={t("state.projectionSub")} action={<Why text={t("state.whyProjection")} />}>
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0">
          <div className="space-y-3 mb-4">
            <GradeStack counts={baselineCounts} label={t("state.baselineRow")} />
            <GradeStack counts={end} label={t("state.projectedRow")} highlight sub={`C to B ${r.moves.CtoB} · D to C ${r.moves.DtoC}`} />
          </div>
          <div className="h-56 -ml-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={tok.line} vertical={false} />
                <XAxis dataKey="m" tick={{ fontSize: 11, fill: tok.muted }} tickLine={false} axisLine={{ stroke: tok.line }} interval={s.wireframe ? 2 : "preserveStartEnd"} />
                <YAxis tick={{ fontSize: 11, fill: tok.muted }} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtNum(v)} />
                <Tooltip contentStyle={{ background: tok.card, border: `1px solid ${tok.line}`, borderRadius: 10, fontSize: 12, color: tok.ink }} formatter={(v) => fmtNum(Number(v))} />
                {(["D", "C", "B", "A"] as GradeCode[]).map((g) => (
                  <Area key={g} type="monotone" dataKey={g} stackId="1" name={g === "A" ? "A+ and A" : g} stroke={wire ? tok.muted : tok[GRADE_VAR[g]]} fill={fillFor(g)} fillOpacity={0.85} isAnimationActive={false} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <ChartSummary>{t("state.projectionSummary", { cb: r.moves.CtoB, dc: r.moves.DtoC, b: fmtNum(end.B), c: fmtNum(end.C), d: fmtNum(end.D), f: r.facilitators })}</ChartSummary>
        </div>
        <div className="space-y-3 text-sm">
          <div className="font-semibold">{t("state.assumptions")}</div>
          <Assumption label={t("state.facilitatorsPerBlock")} value={`${params.facilitatorsPerBlock} (${r.facilitators} ${t("state.inTotal")})`}>
            <Segmented label={t("state.facilitatorsPerBlock")} size="sm" value={String(params.facilitatorsPerBlock)} options={[{ value: "1", label: "1" }, { value: "2", label: "2" }]} onChange={(v) => set("facilitatorsPerBlock", Number(v))} />
          </Assumption>
          <Assumption label={t("state.daysPerGP")} value={`${params.daysPerGPPerMonth}`}>
            <Segmented label={t("state.daysPerGP")} size="sm" value={String(params.daysPerGPPerMonth)} options={["1", "2", "4"].map((v) => ({ value: v, label: v }))} onChange={(v) => set("daysPerGPPerMonth", Number(v))} />
          </Assumption>
          <Assumption label={t("state.paceDays")} value={`${params.gpWorkDaysPerMonth}`}>
            <Segmented label={t("state.paceDays")} size="sm" value={String(params.gpWorkDaysPerMonth)} options={["2", "3", "4"].map((v) => ({ value: v, label: v }))} onChange={(v) => set("gpWorkDaysPerMonth", Number(v))} />
          </Assumption>
          <Assumption label={t("state.completion")} value={pct(params.completionShare)}>
            <input type="range" min={0.3} max={0.9} step={0.1} value={params.completionShare} onChange={(e) => set("completionShare", Number(e.target.value))} className="w-full accent-[var(--green)]" aria-label={t("state.completion")} />
          </Assumption>
          <Assumption label={t("state.policy")} value="">
            <select value={params.policy} onChange={(e) => set("policy", e.target.value as Policy)} className="w-full rounded-sm2 border hairline bg-card min-h-9 px-2 text-sm">
              <option value="fastest">{t("state.policy.fastest")}</option>
              <option value="lowest">{t("state.policy.lowest")}</option>
              {themes.map((th) => <option key={th.id} value={`theme:${th.id}`}>{t("state.policy.theme")}: {th.short}</option>)}
            </select>
          </Assumption>
          <div className="flex flex-wrap gap-1.5 pt-1"><Chip>{t("state.focusCD")}</Chip><Chip>{t("state.oneStep")}</Chip></div>
        </div>
      </div>
    </Card>
  );
}
function Assumption({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex justify-between gap-2 text-muted mb-1"><span>{label}</span><span className="tabular text-ink font-medium">{value}</span></div>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- tile map
export function TileMap({ regime, highlight, onPick }: { regime: Regime; highlight?: string; onPick?: (id: string) => void }) {
  const { t, s } = useApp(); const nav = useNavigate();
  const rows = districtRows(regime); const byId = new Map(rows.map((r) => [r.id, r]));
  const cell = 64; const gap = 4; const cols = 12; const nrows = 5;
  const W = cols * (cell + gap); const H = nrows * (cell + gap);
  const pickId = (id: string) => (onPick ? onPick(id) : nav(`/district/${id}`));
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="group" aria-label={t("state.mapLabel")}>
        {districts.map((d) => {
          const x = d.tile.col * (cell + gap); const y = d.tile.row * (cell + gap);
          const row = byId.get(d.id); const active = !d.outOfScope && d.regime === regime;
          const fill = active && row ? scoreFill(row.avg) : null;
          const isHi = highlight === d.id;
          const label = d.code;
          return (
            <g key={d.id} transform={`translate(${x},${y})`}
              {...(active ? { role: "button", tabIndex: 0, "aria-label": `${d.name}: average ${row ? row.avg.toFixed(0) : ""}`, onClick: () => pickId(d.id), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter") pickId(d.id); }, style: { cursor: "pointer" } } : {})}>
              <title>{d.outOfScope ? `${d.name}: Sixth Schedule council, out of scope` : active ? `${d.name}: average ${row?.avg.toFixed(1)}` : `${d.name}: switch regime to view`}</title>
              <rect width={cell} height={cell} rx={9}
                style={{
                  fill: s.wireframe ? "var(--card)" : fill ? fill.bg : "var(--card)",
                  stroke: isHi ? "var(--ink)" : "var(--line)", strokeWidth: isHi ? 2.5 : 1,
                  strokeDasharray: d.outOfScope ? "4 3" : undefined, opacity: active ? 1 : 0.55,
                }} />
              <text x={cell / 2} y={cell / 2 - 2} textAnchor="middle" fontSize={15} fontWeight={600} className="max-sm:[font-size:20px] max-sm:translate-y-[7px]"
                style={{ fill: s.wireframe || !fill ? "var(--muted)" : fill.fg }}>{label}</text>
              {active && row && <text className="max-sm:hidden" x={cell / 2} y={cell / 2 + 15} textAnchor="middle" fontSize={11} style={{ fill: s.wireframe || !fill ? "var(--muted)" : fill.fg, opacity: 0.9 }}>{row.avg.toFixed(0)}</text>}
              {d.isPilot && active && <circle cx={cell - 9} cy={9} r={4} style={{ fill: "var(--card)", stroke: "var(--ink)", strokeWidth: 1.5 }} />}
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-xs text-muted">
        {SCORE_BANDS.map((b) => { const f = scoreFill(b.min + 0.1); return <span key={b.label} className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[3px] border hairline" style={{ background: f.bg }} />{b.label}</span>; })}
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-[1.5px] border-ink bg-card" />{t("state.pilot")}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[3px] border border-dashed border-muted" />{t("state.outOfScope")}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- freshness
export function FreshnessStrip({ regime, districtId }: { regime: Regime; districtId?: string }) {
  const { t } = useApp();
  const shares = freshnessShares(regime, districtId);
  const live = shares.filter((x) => x.kind === "live").sort((a, b) => (a.share ?? 0) - (b.share ?? 0));
  const other = shares.filter((x) => x.kind !== "live");
  return (
    <Card id="panel-freshness" title={t("state.freshness")} sub={t("state.freshnessSub")} action={<Why text={t("state.whyFreshness")} />}>
      <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
        {live.map((x) => {
          const v = x.share ?? 0; const tone = v >= 0.7 ? "var(--green)" : v >= 0.4 ? "var(--amber)" : "var(--red)";
          return (
            <li key={x.id}>
              <div className="flex justify-between gap-2 text-sm"><span className="truncate">{x.name}</span><span className="tabular font-semibold">{pct(v)}</span></div>
              <div className="h-1.5 mt-1 rounded-full bg-track overflow-hidden"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${v * 100}%`, background: tone }} /></div>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-1.5 mt-4">
        {other.map((x) => <Chip key={x.id} tone={x.kind === "planned" ? "neutral" : "blue"}>{x.name} · {x.kind === "planned" ? t("common.notConnected") : t("state.reference")}</Chip>)}
      </div>
      <ChartSummary>{t("state.freshnessSummary", { worst: live.slice(0, 2).map((x) => `${x.name} (${pct(x.share ?? 0)})`).join(", "), n: other.filter((x) => x.kind === "planned").length })}</ChartSummary>
    </Card>
  );
}

// ---------------------------------------------------------------- heatmap
export function ThemeHeatmap({ regime }: { regime: Regime }) {
  const { t, s } = useApp(); const nav = useNavigate();
  const rows = [...districtRows(regime)].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Card id="panel-heatmap" title={t("state.heatmap")} sub={t("state.heatmapSub")} action={<ScoringInfo />}>
      <div className="overflow-x-auto scrollbar-thin -mx-1 px-1">
        <table className="w-full text-xs border-separate border-spacing-[2px]">
          <thead><tr>
            <th className="text-left font-medium text-muted pr-2 sticky left-0 bg-card min-w-[88px]">{t("nav.district")}</th>
            {themes.map((th) => <th key={th.id} className="font-medium text-muted w-[30px]" title={th.en}>T{th.id}</th>)}
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="cursor-pointer" onClick={() => nav(`/district/${r.id}`)}>
                <td className="pr-2 truncate max-w-[110px] sticky left-0 bg-card">{r.name}</td>
                {r.themes.map((v, i) => { const f = scoreFill(v); return (
                  <td key={i} className="text-center tabular rounded-[4px] h-7" style={{ background: s.wireframe ? "transparent" : f.bg, color: s.wireframe ? "var(--ink)" : f.fg, outline: s.wireframe ? "1px solid var(--line)" : undefined }}>{Math.round(v)}</td>
                ); })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted mt-3 leading-5">{themes.map((th) => `T${th.id} ${th.short}`).join(" · ")}</p>
      <ChartSummary>{t("state.heatmapSummary")}</ChartSummary>
    </Card>
  );
}

// ---------------------------------------------------------------- league table
const KEY_LABEL: Record<ComplianceKey, string> = { planUploaded: "league.plan", provisionalAccounts: "league.accounts", sabha: "league.sabha", osrOk: "league.osr", paiValidated: "league.pai" };
export function LeagueTable({ regime }: { regime: Regime }) {
  const { t } = useApp();
  const [sortBy, setSortBy] = useState<ComplianceKey | "overall">("overall");
  const rows = [...districtRows(regime)].sort((a, b) => (sortBy === "overall" ? b.overall - a.overall : b.rates[sortBy] - a.rates[sortBy]));
  return (
    <Card id="panel-league" title={t("state.league")} sub={t("state.leagueSub")}>
      <div className="overflow-x-auto scrollbar-thin -mx-1 px-1">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted border-b hairline">
              <th className="py-2 pr-2 font-medium w-7">#</th>
              <th className="py-2 pr-2 font-medium">{t("nav.district")}</th>
              {[...COMPLIANCE_KEYS, "overall" as const].map((k) => (
                <th key={k} className={cx("py-2 px-1 font-medium text-right", k !== "overall" && "hidden md:table-cell")}>
                  <button onClick={() => setSortBy(k)} className={cx("hover:text-ink", sortBy === k && "text-ink font-semibold")}>{k === "overall" ? t("league.overall") : t(KEY_LABEL[k])}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className="border-b hairline last:border-0">
                <td className="py-2 pr-2 text-muted tabular">{i + 1}</td>
                <td className="py-2 pr-2"><Link to={`/district/${r.id}`} className="hover:underline">{r.name}</Link>{r.isPilot && <span className="ml-1.5 text-xs text-muted">{t("state.pilot")}</span>}</td>
                {COMPLIANCE_KEYS.map((k) => <td key={k} className="py-2 px-1 text-right tabular hidden md:table-cell">{pct(r.rates[k])}</td>)}
                <td className="py-2 pl-1 text-right">
                  <div className="flex items-center justify-end gap-2"><div className="w-16 h-1.5 rounded-full bg-track overflow-hidden"><div className="h-full bg-green rounded-full" style={{ width: `${r.overall * 100}%` }} /></div><span className="tabular w-9">{pct(r.overall)}</span></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ChartSummary>{t("state.leagueSummary")}</ChartSummary>
    </Card>
  );
}

export { GRADES_DESC };
