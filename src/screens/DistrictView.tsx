// S2. District view (CEO ZP) and Block view (BDO). Same layout, scoped down.
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { blockById, blocksInDistrict, details, districtById, facilitatorById, themes, unitsInBlock, unitsInDistrict } from "../data";
import { gradeMin, nextGrade } from "../engine/pai";
import { baselineCounts, gradeCounts, liveStat, pathOf, type UnitStat } from "../data/stats";
import { useApp } from "../state/app";
import { pilotBlock, pilotDistrict } from "../state/roles";
import { useFocusPanel } from "../lib/useFocus";
import { daysSince, fmtDateShort, fmtNum, relDays } from "../lib/format";
import { Button, Card, ChartSummary, Chip, Delta, Dot, GradeChip, Honest, PageHeader, ScoringInfo, StatTile, cx } from "../components/ui";
import { FreshnessStrip, ProjectionPanel, useProjectionParams } from "../components/officer";
import { GradeLegend, GradeStack } from "../components/charts";
import { Icon } from "../components/icons";
import type { GradeCode } from "../types";

export default function DistrictView({ scope }: { scope: "district" | "block" }) {
  const { s, d, t } = useApp(); const nav = useNavigate();
  const params = useParams(); const [q, setQ] = useSearchParams();
  useFocusPanel(["panel"]);
  const blockId = scope === "block" ? params.id ?? pilotBlock(s.regime) : null;
  const block = blockId ? blockById.get(blockId) : null;
  const districtId = block?.districtId ?? params.id ?? pilotDistrict(s.regime);
  const district = districtById.get(districtId);
  const units = useMemo(() => (blockId ? unitsInBlock(blockId) : unitsInDistrict(districtId)), [blockId, districtId]);
  const stats = useMemo(() => units.map((g) => liveStat(g, s.done[g.id])), [units, s.done]);
  const [pp, setPp] = useProjectionParams();
  const view = q.get("view"); const filter = q.get("filter");
  const [grade, setGrade] = useState<GradeCode | "">(""); const [weak, setWeak] = useState(0);
  const [limit, setLimit] = useState(30);

  const setView = (v: string | null) => { if (v) q.set("view", v); else q.delete("view"); setQ(q, { replace: true }); };
  const setFilter = (v: string | null) => { if (v) q.set("filter", v); else q.delete("filter"); setQ(q, { replace: true }); };

  const rows = stats.filter((x) => (!grade || x.grade === grade) && (!weak || x.weakestTheme === weak) && (filter !== "missed-plan" || !x.comp.planUploaded));
  const fastest = useMemo(() => stats.filter((x) => nextGrade(x.grade) && x.grade !== "A" && x.grade !== "A+").map((x) => ({ x, p: pathOf(x.g) }))
    .filter((y) => y.p.reached).sort((a, b) => a.p.totalDays - b.p.totalDays || a.p.actions.length - b.p.actions.length).slice(0, 20), [stats]);
  const risk = useMemo(() => stats.filter((x) => x.grade !== "D").map((x) => ({ x, m: x.composite - gradeMin(x.grade) })).filter((y) => y.m < 1.5).sort((a, b) => a.m - b.m), [stats]);
  if (!district) return <PageHeader title={t("district.notFound")} />;
  const btr = district.regime === "BTR";
  const avg = stats.reduce((a, x) => a + x.composite, 0) / stats.length;
  const counts = gradeCounts(stats);
  const open = (id: string) => { d({ type: "gp", id }); nav("/home"); };
  const blocks = blocksInDistrict(districtId);

  return (
    <>
      <PageHeader eyebrow={<span className="inline-flex flex-wrap items-center gap-2">{scope === "block" ? <Link to={`/district/${districtId}`} className="hover:underline">{district.name}</Link> : t(btr ? "district.eyebrowBTR" : "district.eyebrow")}{district.isPilot && <Chip tone="green">{t("state.pilot")}</Chip>}</span>}
        title={block ? block.name : district.name}
        sub={scope === "block" ? t("district.blockSub") : t("district.sub")}
        right={<Button variant="primary" onClick={() => setView(view === "fastest" ? null : "fastest")}><Icon name="route" size={16} />{t("district.fastest")}</Button>} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
        <StatTile value={fmtNum(units.length)} label={t("district.units")} sub={blockId ? facilitatorById.get(block!.facilitatorId)?.name : `${blocks.length} ${t("district.blocks")}`} />
        <StatTile value={<span className="inline-flex items-center gap-1.5">{avg.toFixed(1)}<ScoringInfo /></span>} label={t("district.avg")} />
        {(["A", "B", "C", "D"] as GradeCode[]).map((g) => (
          <StatTile key={g} tone={g === "C" ? "amber" : g === "D" ? "red" : "green"} value={fmtNum(counts[g] + (g === "A" ? counts["A+"] : 0))} label={<span className="inline-flex items-center gap-1.5"><GradeChip grade={g} size="sm" label={false} />{t(`grade.${g}`)}</span>} />
        ))}
      </div>

      {view === "fastest" && (
        <Card className="mb-4" id="panel-fastest" title={t("district.fastestTitle", { n: fastest.length })} sub={t("district.fastestSub")}
          action={<><ScoringInfo /><Button size="sm" variant="ghost" ariaLabel={t("common.close")} onClick={() => setView(null)}><Icon name="close" size={16} /></Button></>}>
          <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {fastest.map(({ x, p }, i) => (
              <li key={x.g.id}><button onClick={() => open(x.g.id)} className="w-full text-left rounded-sm2 border hairline p-3 hover:bg-track/40 flex items-center gap-3">
                <span className="w-5 text-xs text-muted tabular">{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block truncate font-medium text-sm">{x.g.name}</span>
                  <span className="text-xs text-muted">{p.actions.length} {t("district.actions")} · {p.totalDays} {t("common.days")} · {p.from.toFixed(1)} to {p.to.toFixed(1)}</span></span>
                <GradeChip grade={p.fromGrade} size="sm" label={false} /><Icon name="chevronRight" size={14} className="text-muted" /><GradeChip grade={p.toGrade} size="sm" label={false} />
              </button></li>
            ))}
          </ol>
          <ChartSummary>{t("district.fastestSummary", { a: (fastest.reduce((a, y) => a + y.p.actions.length, 0) / Math.max(1, fastest.length)).toFixed(1), d: Math.round(fastest.reduce((a, y) => a + y.p.totalDays, 0) / Math.max(1, fastest.length)) })}</ChartSummary>
        </Card>
      )}
      {view === "risk" && (
        <Card className="mb-4" id="panel-risk" title={t("district.riskTitle", { n: risk.length })} sub={t("district.riskSub")} action={<Button size="sm" variant="ghost" onClick={() => setView(null)}><Icon name="close" size={16} /></Button>}>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {risk.slice(0, 24).map(({ x, m }) => (
              <li key={x.g.id}><button onClick={() => open(x.g.id)} className="w-full text-left rounded-sm2 border hairline p-3 hover:bg-track/40 flex items-center gap-3">
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{x.g.name}</span><span className="text-xs text-muted">{x.composite.toFixed(1)} · {t("state.margin", { m: m.toFixed(1) })}</span></span>
                <GradeChip grade={x.grade} size="sm" label={false} />
              </button></li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-12" id="panel-table" title={t("district.table", { n: rows.length })}
          sub={btr ? t("district.tableSubBTR") : t("district.tableSub")} action={<ScoringInfo />}>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <select aria-label={t("district.filterGrade")} value={grade} onChange={(e) => setGrade(e.target.value as GradeCode | "")} className="rounded-sm2 border hairline bg-card min-h-9 px-2 text-sm">
              <option value="">{t("district.allGrades")}</option>{(["A", "B", "C", "D"] as GradeCode[]).map((g) => <option key={g} value={g}>{t("common.grade")} {g}</option>)}
            </select>
            <select aria-label={t("district.filterWeak")} value={weak} onChange={(e) => setWeak(Number(e.target.value))} className="rounded-sm2 border hairline bg-card min-h-9 px-2 text-sm max-w-[60vw]">
              <option value={0}>{t("district.anyWeakness")}</option>{themes.map((th) => <option key={th.id} value={th.id}>{t("district.weakIn")} {th.short}</option>)}
            </select>
            <button onClick={() => setFilter(filter === "missed-plan" ? null : "missed-plan")} aria-pressed={filter === "missed-plan"}
              className={cx("rounded-full border px-3 min-h-9 text-sm", filter === "missed-plan" ? "bg-amber-soft border-amber/40 text-amber-ink font-medium" : "hairline bg-card")}>
              {t("district.missedPlan")}
            </button>
            <button onClick={() => setView(view === "risk" ? null : "risk")} className={cx("rounded-full border px-3 min-h-9 text-sm", view === "risk" ? "bg-red-soft border-red/30 text-red font-medium" : "hairline bg-card")}>{t("district.atRisk")}</button>
          </div>
          <UnitTable rows={rows.slice(0, limit)} btr={btr} onOpen={open} showBlock={!blockId} />
          {rows.length > limit && <div className="mt-3 text-center"><Button size="sm" onClick={() => setLimit(limit + 60)}>{t("district.showMore", { n: rows.length - limit })}</Button></div>}
        </Card>

        <Card className="lg:col-span-6" id="panel-grades" title={t("state.distribution")}>
          <div className="space-y-4">
            <GradeStack counts={baselineCounts(units)} label={btr ? t("state.seedRowLong") : t("district.baselineRow")} />
            <GradeStack counts={counts} label={t("state.todayRow")} highlight />
            <GradeLegend />
          </div>
          <ChartSummary>{t("district.gradesSummary", { n: units.length, c: counts.C, d: counts.D })}</ChartSummary>
        </Card>
        {!blockId ? (
          <Card className="lg:col-span-6" id="panel-blocks" title={t("district.blocksTitle")}>
            <ul className="divide-y divide-[var(--line)] max-h-[340px] overflow-auto scrollbar-thin">
              {blocks.map((b) => { const bs = stats.filter((x) => x.g.blockId === b.id); const f = facilitatorById.get(b.facilitatorId)!; return (
                <li key={b.id}><Link to={`/block/${b.id}`} className="flex items-center gap-3 py-2 px-1 hover:bg-track/40 rounded-sm2">
                  <span className="min-w-0 flex-1"><span className="block text-sm truncate">{b.name}</span><span className="text-xs text-muted">{bs.length} {t("district.units")} · {f.visitsThisMonth} {t("district.visits")}</span></span>
                  <span className="tabular text-sm">{(bs.reduce((a, x) => a + x.composite, 0) / bs.length).toFixed(1)}</span><Icon name="chevronRight" size={14} className="text-muted" />
                </Link></li>
              ); })}
            </ul>
          </Card>
        ) : <div className="lg:col-span-6"><FreshnessStrip regime={district.regime} districtId={districtId} /></div>}
        {!blockId && <div className="lg:col-span-12"><FreshnessStrip regime={district.regime} districtId={districtId} /></div>}
        <div className="lg:col-span-12">
          <ProjectionPanel units={units} cacheKey={blockId ?? districtId} params={pp} setParams={setPp} baselineCounts={counts} title={t("district.projection")} />
        </div>
      </div>
    </>
  );
}

function UnitTable({ rows, btr, onOpen, showBlock }: { rows: UnitStat[]; btr: boolean; onOpen: (id: string) => void; showBlock: boolean }) {
  const { t } = useApp();
  const next = (id: string) => details[id]?.deadlines.find((x) => daysSince(x.date) <= 0) ?? null;
  return (
    <>
      {/* Phone: cards */}
      <ul className="sm:hidden space-y-2">
        {rows.map((x) => { const dl = next(x.g.id); return (
          <li key={x.g.id}><button onClick={() => onOpen(x.g.id)} className="w-full text-left rounded-sm2 border hairline p-3">
            <div className="flex items-center justify-between gap-2"><span className="font-medium text-sm truncate">{x.g.name}</span><GradeChip grade={x.grade} size="sm" label={false} /></div>
            <div className="flex flex-wrap gap-x-3 text-xs text-muted mt-1">
              <span className="tabular">{x.composite.toFixed(1)}</span><Delta v={x.delta} />
              {!x.comp.planUploaded && <span className="text-amber-ink inline-flex items-center gap-1"><Dot tone="amber" />{t("district.noPlan")}</span>}
              {dl && <span>{t(`deadline.${dl.id}`)} {relDays(dl.date, t)}</span>}
            </div>
          </button></li>
        ); })}
      </ul>
      {/* Laptop: table */}
      <div className="hidden sm:block overflow-x-auto scrollbar-thin">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-muted border-b hairline">
            <th className="py-2 pr-3 font-medium">{t("district.col.name")}</th>
            {showBlock && <th className="py-2 pr-3 font-medium">{t("nav.block")}</th>}
            <th className="py-2 pr-3 font-medium text-right"><span className="inline-flex items-center gap-1">{t("common.score")}<ScoringInfo /></span></th>
            <th className="py-2 pr-3 font-medium">{t("common.grade")}</th>
            <th className="py-2 pr-3 font-medium text-right">{t("district.col.change")}</th>
            <th className="py-2 pr-3 font-medium">{t("district.col.deadline")}</th>
            {btr && <th className="py-2 pr-3 font-medium">{t("district.col.consent")}</th>}
            <th className="py-2 pr-3 font-medium">{t("district.col.facilitator")}</th>
            <th className="py-2 font-medium">{t("district.col.visit")}</th>
          </tr></thead>
          <tbody>
            {rows.map((x) => { const det = details[x.g.id]; const dl = next(x.g.id); const b = blockById.get(x.g.blockId)!; const f = facilitatorById.get(b.facilitatorId);
              const consent = det ? det.sabhas.some((sb) => sb.consentRecord) : null;
              return (
                <tr key={x.g.id} className="border-b hairline last:border-0 hover:bg-track/40 cursor-pointer" onClick={() => onOpen(x.g.id)}>
                  <td className="py-2 pr-3"><span className="font-medium">{x.g.name}</span>{!x.comp.planUploaded && <span className="ml-2 inline-flex items-center gap-1 text-xs text-amber-ink"><Dot tone="amber" />{t("district.noPlan")}</span>}</td>
                  {showBlock && <td className="py-2 pr-3 text-muted whitespace-nowrap">{b.name.replace(" (illustrative)", "")}</td>}
                  <td className="py-2 pr-3 text-right tabular">{x.composite.toFixed(1)}</td>
                  <td className="py-2 pr-3"><GradeChip grade={x.grade} size="sm" /></td>
                  <td className="py-2 pr-3 text-right"><Delta v={x.delta} /></td>
                  <td className="py-2 pr-3 whitespace-nowrap">{dl ? <>{t(`deadline.${dl.id}`)} <span className="text-muted">{relDays(dl.date, t)}</span></> : <span className="text-muted">{t("district.notTracked")}</span>}</td>
                  {btr && <td className="py-2 pr-3">{consent === null ? <span className="text-muted">{t("district.notTracked")}</span> : consent ? <Chip tone="green">{t("district.onFile")}</Chip> : <Chip tone="amber">{t("district.missing")}</Chip>}</td>}
                  <td className="py-2 pr-3 text-muted whitespace-nowrap">{f?.name.replace("Facilitator, ", "") ?? ""}</td>
                  <td className="py-2 text-muted whitespace-nowrap">{det ? <span className={cx(daysSince(det.lastVisit) > 30 && "text-amber-ink")}>{fmtDateShort(det.lastVisit)}</span> : t("district.notTracked")}</td>
                </tr>
              ); })}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="text-sm text-muted py-6 text-center">{t("district.none")}</p>}
      <p className="text-xs text-muted mt-3"><Honest kind="synthetic">{t("district.syntheticNote")}</Honest></p>
    </>
  );
}
