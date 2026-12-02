// S9. Village Environment Record: water tests, flood exposure, farmer field
// observation and pest alerts, biodiversity register, satellite placeholder.
import { Link } from "react-router-dom";
import { CAT, sourceById } from "../data";
import { score } from "../data/derive";
import { useApp } from "../state/app";
import { useUnit } from "../state/useUnit";
import { useFocusPanel } from "../lib/useFocus";
import { fmtDate, fmtDateShort, TODAY_ISO } from "../lib/format";
import { UnitHeader } from "../components/pai";
import { Card, ChartSummary, Chip, Dot, SourceChip, StatTile, Why } from "../components/ui";
import { Icon } from "../components/icons";
import { LiteNotice } from "./Books";

function ThemeLinks({ ids }: { ids: number[] }) {
  const names: Record<number, string> = { 2: "Healthy", 4: "Water Sufficient", 5: "Clean and Green", 1: "Livelihoods" };
  return <div className="flex flex-wrap gap-1.5">{ids.map((i) => <Link key={i} to={`/planner?theme=${i}`}><Chip tone="green">{names[i]}</Chip></Link>)}</div>;
}

export default function Environment() {
  const { t } = useApp();
  const u = useUnit();
  useFocusPanel(["panel"]);
  const det = u.detail;
  if (!det) return <><UnitHeader unit={u} title={t("env.title")} /><LiteNotice /></>;
  const tested = Math.round((score(CAT, u.ind, "T4-ftk-testing") * 11) / 100);
  const tests = det.env.waterTests.map((w, i) => (i < tested && w.result === "untested" ? { ...w, result: "pass" as const, date: TODAY_ISO } : i >= tested ? { ...w, result: "untested" as const, date: null } : w));
  const failed = tests.filter((w) => w.result === "fail").length;
  const budget = score(CAT, u.ind, "T4-water-budgeting") >= 60;
  const pbr = score(CAT, u.ind, "T5-pbr"); const pbrStatus = pbr >= 60 ? "current" : pbr >= 25 ? "outdated" : "none";
  const seasons = ["2024", "2025", "2026"];

  return (
    <>
      <UnitHeader unit={u} title={t("env.title")} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatTile value={`${tested} / 11`} label={t("env.tested")} tone={tested >= 11 ? "green" : "amber"} />
        <StatTile value={String(failed)} label={t("env.failed")} tone={failed ? "red" : "green"} />
        <StatTile value={budget ? t("common.yes") : t("common.no")} label={t("env.budget")} tone={budget ? "green" : "amber"} />
        <StatTile value={t(`env.pbr.${pbrStatus}`)} label={t("env.pbr")} tone={pbrStatus === "current" ? "green" : "amber"} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-7" id="panel-water" title={t("env.water")} sub={t("env.waterSub")} action={<SourceChip name="Jal Jeevan Mission WQMIS" date={det.dataFreshness.jjm} />}>
          <ul className="divide-y divide-[var(--line)]">
            {tests.map((w) => (
              <li key={w.source} className="flex items-center gap-3 py-2 text-sm">
                <Icon name="water" size={17} className="text-blue shrink-0" />
                <span className="flex-1 min-w-0 truncate">{w.source}</span>
                <span className="text-xs text-muted w-16 text-right">{w.date ? fmtDateShort(w.date) : ""}</span>
                <Chip tone={w.result === "pass" ? "green" : w.result === "fail" ? "red" : "neutral"}>{t(`env.result.${w.result}`)}</Chip>
              </li>
            ))}
          </ul>
          {det.checks.filter((c) => c.indicatorId.startsWith("T4")).map((c, i) => (
            <div key={i} className="mt-3 rounded-sm2 bg-amber-soft/60 p-3 text-sm"><span className="font-semibold inline-flex items-center gap-2"><Dot tone="amber" />{t("home.dataCheck")}</span>
              <p className="mt-1">{sourceById.get(c.sourceA)?.name} says {c.valueA}; {sourceById.get(c.sourceB)?.name} says {c.valueB}. <span className="text-muted">{c.advice}</span></p></div>
          ))}
          <div className="mt-3"><ThemeLinks ids={[4, 2]} /></div>
        </Card>

        <div className="lg:col-span-5 grid gap-4">
          <Card id="panel-flood" title={t("env.flood")} sub={t("env.floodSub", { n: det.env.floodSeasonsAffected })} action={<SourceChip name="ASDMA flood reports" date={det.dataFreshness.asdma} />}>
            <div className="flex items-end gap-3 h-28">
              {seasons.map((y, i) => { const v = det.env.floodVillages[i]; return (
                <div key={y} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs tabular">{v}</span>
                  <div className="w-full rounded-t-[6px] bg-blue" style={{ height: `${Math.max(4, (v / Math.max(1, det.villages)) * 80)}px`, opacity: v ? 1 : 0.25 }} />
                  <span className="text-xs text-muted">{y}</span>
                </div>
              ); })}
            </div>
            <ChartSummary>{t("env.floodSummary", { v: det.villages })}</ChartSummary>
          </Card>
          <Card id="panel-pbr" title={t("env.pbr")} action={<Why text={t("env.whyPbr")} />}>
            <div className="flex items-center gap-2"><Dot tone={pbrStatus === "current" ? "green" : "amber"} /><span className="font-medium">{t(`env.pbr.${pbrStatus}`)}</span></div>
            <p className="text-sm text-muted mt-1">{t("env.pbrNote")}</p>
            <div className="mt-3"><ThemeLinks ids={[5]} /></div>
          </Card>
        </div>

        <Card className="lg:col-span-7" id="panel-aesa" title={t("env.aesa")} sub={t("env.aesaSub", { n: det.env.aesaLogs })} action={<SourceChip name="Field baselines (simulated)" date={det.dataFreshness.field_baseline} />}>
          <ul className="divide-y divide-[var(--line)]">
            {det.env.pestAlerts.map((p, i) => (
              <li key={i} className="flex items-center gap-3 py-2.5 text-sm">
                <Icon name="leaf" size={17} className="text-green shrink-0" />
                <span className="flex-1"><span className="font-medium">{p.pest}</span> <span className="text-muted">on {p.crop} · {fmtDate(p.date)}</span></span>
                <Chip tone={p.level === "act" ? "amber" : "neutral"}>{t(`env.level.${p.level}`)}</Chip>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted mt-2">{t("env.aesaNote")}</p>
          <div className="mt-3"><ThemeLinks ids={[1, 5]} /></div>
        </Card>
        <Card className="lg:col-span-5" id="panel-satellite" title={t("env.satellite")}>
          <div className="relative rounded-sm2 overflow-hidden border hairline aspect-[16/9] bg-track">
            <svg viewBox="0 0 160 90" className="absolute inset-0 w-full h-full" aria-hidden="true">
              <defs><pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" style={{ stroke: "var(--line)" }} strokeWidth="0.5" /></pattern></defs>
              <rect width="160" height="90" fill="url(#grid)" />
              <path d="M0 52 C30 40 50 62 80 50 S130 36 160 46" fill="none" style={{ stroke: "var(--blue)" }} strokeWidth="5" opacity="0.4" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center"><Chip tone="blue">{t("env.phase2")}</Chip></div>
          </div>
          <p className="text-sm text-muted mt-2">{t("env.satelliteNote")}</p>
        </Card>
      </div>
    </>
  );
}
