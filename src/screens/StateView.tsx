// S1. State Command Centre (Commissioner; BTC Executive Member in BTR mode).
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { REAL_TOTALS, districtById, facts, gpById, unitsIn } from "../data";
import { gradeMin } from "../engine/pai";
import type { GradeCode } from "../types";
import { baselineCounts, gradeCounts, portfolio, unitStat } from "../data/stats";
import { useApp } from "../state/app";
import { useFocusPanel } from "../lib/useFocus";
import { fmtDate, fmtNum } from "../lib/format";
import { Card, ChartSummary, GradeChip, Honest, PageHeader, ScoringInfo, Segmented, StatTile, Why } from "../components/ui";
import { FreshnessStrip, LeagueTable, ProjectionPanel, ThemeHeatmap, TileMap, useProjectionParams } from "../components/officer";
import { GradeLegend, GradeStack } from "../components/charts";
import { Icon } from "../components/icons";

export default function StateView() {
  const { s, d, t } = useApp(); const nav = useNavigate();
  useFocusPanel(["panel"]);
  const regime = s.regime; const btr = regime === "BTR";
  const units = useMemo(() => unitsIn(regime), [regime]);
  const stats = useMemo(() => units.map(unitStat), [units]);
  const base = useMemo(() => (btr ? gradeCounts(stats) : baselineCounts(units)), [btr, stats, units]);
  const today = useMemo(() => gradeCounts(stats), [stats]);
  const [params, setParams] = useProjectionParams();
  const proj = useMemo(() => portfolio(units, regime, params), [units, regime, params]);
  const [row1, setRow1] = useState<"baseline" | "today">("baseline");

  const movers = useMemo(() => [...proj.movers].sort((a, b) => b.gain - a.gain).slice(0, 10), [proj]);
  const atRisk = useMemo(() => stats.filter((x) => x.grade !== "D").map((x) => ({ x, margin: x.composite - gradeMin(x.grade) })).sort((a, b) => a.margin - b.margin).slice(0, 10), [stats]);
  const openGp = (id: string) => { d({ type: "gp", id }); nav("/home"); };
  const total = btr ? units.length : REAL_TOTALS.gps;
  const tiles: { g: GradeCode; tone: "green" | "amber" | "red" | undefined }[] = [{ g: "A", tone: "green" }, { g: "B", tone: "green" }, { g: "C", tone: "amber" }, { g: "D", tone: "red" }];

  return (
    <>
      <PageHeader eyebrow={btr ? t("state.eyebrowBTR") : t("state.eyebrow")} title={t("state.title")}
        sub={btr ? t("state.subBTR") : t("state.sub")}
        right={btr ? <Honest kind="illustrative">{t("state.btrScore")}</Honest> : (
          <a href={REAL_TOTALS.source} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-blue hover:underline">
            <Icon name="external" size={15} />{t("state.sourceLink", { date: fmtDate(REAL_TOTALS.released) })}
          </a>
        )} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-4" id="panel-headline">
        <StatTile value={fmtNum(total)} label={btr ? t("state.vcdcs") : t("state.gps")} sub={btr ? t("state.approx") : `PAI 2.0 · FY ${REAL_TOTALS.fy}`} />
        {tiles.map(({ g, tone }) => (
          <StatTile key={g} tone={tone} value={fmtNum(btr ? today[g] + (g === "A" ? today["A+"] : 0) : (REAL_TOTALS[g] as number) + (g === "A" ? REAL_TOTALS["A+"] : 0))}
            label={<span className="inline-flex items-center gap-1.5"><GradeChip grade={g} size="sm" label={false} />{t(`grade.${g}`)}</span>} />
        ))}
        <StatTile className="col-span-2 sm:col-span-1" value={<span className="text-green">+{fmtNum(proj.moves.CtoB + proj.moves.DtoC)}</span>}
          label={t("state.projectedTile")} sub={<Honest kind="illustrative" />}>
          <button onClick={() => document.getElementById("panel-projection")?.scrollIntoView({ behavior: "smooth" })} className="mt-2 text-xs text-blue hover:underline">{t("state.seeAssumptions")}</button>
        </StatTile>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-6" id="panel-grades" title={t("state.distribution")}
          action={<Segmented label={t("state.distribution")} size="sm" value={row1} onChange={setRow1}
            options={[{ value: "baseline", label: btr ? t("state.seedRow") : `FY ${REAL_TOTALS.fy}` }, { value: "today", label: t("state.todaySim") }]} />}>
          <div className="space-y-4">
            <GradeStack counts={row1 === "baseline" ? base : today} label={row1 === "baseline" ? (btr ? t("state.seedRowLong") : t("state.baselineRowReal")) : t("state.todayRow")} highlight />
            <GradeStack counts={proj.byMonth[params.months]} label={t("state.projectedRow")} sub={t("common.illustrative")} />
            <GradeLegend />
          </div>
          <ChartSummary>{btr ? t("state.distSummaryBTR", { n: fmtNum(units.length) }) : t("state.distSummary", { a: REAL_TOTALS.A, total: fmtNum(REAL_TOTALS.gps), cd: fmtNum(REAL_TOTALS.C + REAL_TOTALS.D) })}</ChartSummary>
        </Card>

        <Card className="lg:col-span-6" id="panel-map" title={t("state.map")} sub={t("state.mapSub")} action={<ScoringInfo />}>
          <TileMap regime={regime} />
        </Card>

        <div className="lg:col-span-12"><FreshnessStrip regime={regime} /></div>
        <div className="lg:col-span-12"><ProjectionPanel units={units} cacheKey={regime} params={params} setParams={setParams} baselineCounts={btr ? today : base} /></div>

        <Card className="lg:col-span-6" id="panel-movers" title={t("state.movers")} sub={t("state.moversSub")} action={<ScoringInfo />}>
          <ol className="divide-y divide-[var(--line)]">
            {movers.map((m, i) => { const g = gpById.get(m.id)!; return (
              <li key={m.id}><button onClick={() => openGp(m.id)} className="w-full flex items-center gap-3 py-2 text-left hover:bg-track/40 rounded-sm2 px-1">
                <span className="w-5 text-xs text-muted tabular">{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm">{g.name}</span><span className="text-xs text-muted">{districtById.get(g.districtId)!.name} · +{m.gain.toFixed(1)} {t("common.points")} · {t("state.month", { m: m.month })}</span></span>
                <GradeChip grade={m.from} size="sm" label={false} /><Icon name="chevronRight" size={14} className="text-muted" /><GradeChip grade={m.to} size="sm" label={false} />
              </button></li>
            ); })}
          </ol>
        </Card>
        <Card className="lg:col-span-6" id="panel-risk" title={t("state.atRisk")} sub={t("state.atRiskSub")} action={<ScoringInfo />}>
          <ol className="divide-y divide-[var(--line)]">
            {atRisk.map(({ x, margin }, i) => (
              <li key={x.g.id}><button onClick={() => openGp(x.g.id)} className="w-full flex items-center gap-3 py-2 text-left hover:bg-track/40 rounded-sm2 px-1">
                <span className="w-5 text-xs text-muted tabular">{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm">{x.g.name}</span><span className="text-xs text-muted">{districtById.get(x.g.districtId)!.name}</span></span>
                <span className="text-xs text-muted tabular">{x.composite.toFixed(1)} · {t("state.margin", { m: margin.toFixed(1) })}</span>
                <GradeChip grade={x.grade} size="sm" label={false} />
              </button></li>
            ))}
          </ol>
        </Card>

        <div className="lg:col-span-7"><LeagueTable regime={regime} /></div>
        <div className="lg:col-span-5"><ThemeHeatmap regime={regime} /></div>
      </div>
      <p className="text-xs text-muted mt-4">{t("state.factsNote", { zp: facts.assamStructure.zillaParishads, ap: facts.assamStructure.anchalikPanchayats })} <Why text={t("state.whyPAI")} /></p>
    </>
  );
}
