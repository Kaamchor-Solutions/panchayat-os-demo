// S4. PAI Planner: theme picker, indicator table, action library, live simulator,
// path to next grade, award readiness and the PAI data entry pack.
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CAT, actions, indicators, isRegistrySource, sourceName, themes } from "../data";
import { gradeMin, nextGrade, pathToNextGrade, projectGP, withPrerequisites, actionGain } from "../engine/pai";
import { osrPerHousehold, rawValue } from "../data/derive";
import { useApp } from "../state/app";
import { useUnit } from "../state/useUnit";
import { useFocusPanel } from "../lib/useFocus";
import { fmtInr } from "../lib/format";
import { UnitHeader, useActionTitle } from "../components/pai";
import { Bar, Button, Card, Chip, Delta, GradeChip, ScoringInfo, SourceChip, Why, cx } from "../components/ui";
import { Icon } from "../components/icons";

const AWARD_BAND = 75; // illustrative "top band" for National Panchayat Award readiness

export default function Planner() {
  const { s, d, t } = useApp();
  const u = useUnit();
  const title = useActionTitle();
  const [q, setQ] = useSearchParams();
  useFocusPanel(["panel"]);
  const weakest = u.themes.indexOf(Math.min(...u.themes)) + 1;
  const themeId = Number(q.get("theme")) || weakest;
  const sel = s.plannerSel[u.id] ?? [];
  const setSel = (ids: string[]) => d({ type: "plannerSel", gp: u.id, ids });
  const done = new Set(u.done);

  const proj = useMemo(() => projectGP(CAT, u.ind, sel), [u.ind, sel]);
  const path = useMemo(() => pathToNextGrade(CAT, u.ind, u.done), [u.ind, u.done]);
  const [showPath, setShowPath] = useState(q.get("path") === "next-grade");

  // Deep link ?path=next-grade selects the cheapest path once.
  useEffect(() => {
    if (q.get("path") === "next-grade") { setSel(path.actions); setShowPath(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.get("path"), u.id]);

  const toggle = (id: string) => {
    if (sel.includes(id)) {
      // Removing an action also removes actions that depend on it.
      const drop = new Set([id]); let changed = true;
      while (changed) { changed = false; for (const x of sel) if (!drop.has(x) && CAT.actionById.get(x)!.prerequisites.some((p) => drop.has(p))) { drop.add(x); changed = true; } }
      setSel(sel.filter((x) => !drop.has(x)));
    } else setSel([...new Set([...sel, ...withPrerequisites(CAT, [id], u.done)])]);
  };

  const th = themes[themeId - 1];
  const themeInds = indicators.filter((i) => i.themeId === themeId);
  const themeActions = actions.filter((a) => a.theme_id === themeId || a.indicator_ids.some((id) => id.startsWith(`T${themeId}-`)));
  const next = nextGrade(u.grade); const nextMin = next ? gradeMin(next) : 100;
  const gradeUp = proj.grade !== u.grade;

  return (
    <>
      <UnitHeader unit={u} title={t("nav.planner")} />

      {/* Simulator summary */}
      <div className="sticky top-14 lg:top-[60px] z-30 -mx-4 px-4 py-2 bg-bg/95 backdrop-blur mb-4" id="panel-sim">
        <div className="card p-3 sm:p-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div>
              <div className="text-xs text-muted flex items-center gap-1">{t("planner.now")}<ScoringInfo /></div>
              <div className="flex items-center gap-1.5 mt-0.5"><span className="text-xl sm:text-2xl font-bold tabular">{u.composite.toFixed(1)}</span><GradeChip grade={u.grade} size="sm" label={false} /></div>
            </div>
            <Icon name="chevronRight" className="text-muted shrink-0" />
            <div className="min-w-0">
              <div className="text-xs text-muted">{t("planner.simulated")} · {sel.length} {t("planner.actionsTicked")}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-xl sm:text-2xl font-bold tabular">{proj.composite.toFixed(1)}</span>
                <span className={cx("transition-transform", gradeUp && "scale-110")}><GradeChip grade={proj.grade} size="sm" label={false} /></span>
                <span className="text-sm"><Delta v={proj.deltaComposite} /></span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <Button variant="primary" size="sm" onClick={() => { setSel(path.actions); setShowPath(true); }} disabled={!next}>
              <Icon name="route" size={16} />{t("planner.pathButton")}
            </Button>
            <Button size="sm" onClick={() => { setSel([]); setShowPath(false); if (q.get("path")) { q.delete("path"); setQ(q, { replace: true }); } }} disabled={!sel.length}>{t("common.reset")}</Button>
            <Link to="/pack" className="inline-flex items-center gap-1.5 rounded-sm2 border hairline bg-card min-h-9 px-3 text-sm font-medium hover:bg-track"><Icon name="print" size={16} />{t("planner.export")}</Link>
          </div>
        </div>
      </div>

      {showPath && (
        <Card className="mb-4" id="panel-path" title={t("planner.pathTitle", { g: path.toGrade })}
          sub={path.reached ? t("planner.pathSub", { n: path.actions.length, days: path.totalDays, cost: path.totalCost ? fmtInr(path.totalCost) : t("common.free") }) : t("planner.pathNone")}
          action={<Why text={t("planner.whyPath")} />}>
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {path.actions.map((id, i) => {
              const a = CAT.actionById.get(id)!;
              return (
                <li key={id} className="flex items-start gap-3 rounded-sm2 border hairline p-3">
                  <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-green-soft text-green text-xs font-bold">{i + 1}</span>
                  <div className="min-w-0">
                    <div className="font-medium leading-snug" lang={s.lang === "as" ? "as" : undefined}>{title(a)}</div>
                    <div className="text-xs text-muted mt-0.5">{themes[a.theme_id - 1].short} · {a.effort_days} {t("common.days")}</div>
                  </div>
                </li>
              );
            })}
          </ol>
          {path.reached && <p className="text-sm mt-3">{t("planner.pathResult", { from: path.from.toFixed(1), to: path.to.toFixed(1) })} <GradeChip grade={path.toGrade} size="sm" /></p>}
        </Card>
      )}

      {/* Theme picker */}
      <div role="tablist" aria-label={t("planner.themes")} className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5 mb-4" id="panel-themes">
        {themes.map((x, i) => {
          const active = x.id === themeId; const v = u.themes[i]; const dv = proj.themes[i] - v;
          return (
            <button key={x.id} role="tab" aria-selected={active} onClick={() => { q.set("theme", String(x.id)); setQ(q, { replace: true }); }}
              className={cx("rounded-sm2 border px-2.5 py-2 text-left min-h-14 transition", active ? "bg-card border-green ring-1 ring-green" : "bg-card/60 hairline hover:bg-card")}>
              <div className="text-xs text-muted truncate" lang={s.lang === "as" ? "as" : undefined}>{s.lang === "as" ? x.as : x.short}</div>
              <div className="flex items-baseline gap-1.5">
                <span className={cx("text-lg font-bold tabular", v < 40 ? "text-red" : v < 60 ? "text-amber-ink" : "text-ink")}>{Math.round(v)}</span>
                {dv >= 0.5 && <span className="text-xs font-semibold text-green tabular">+{dv.toFixed(0)}</span>}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-7" id="panel-indicators"
          title={<span lang={s.lang === "as" ? "as" : undefined}>{s.lang === "as" ? th.as : th.en}</span>}
          sub={t("planner.themeScore", { now: Math.round(u.themes[themeId - 1]), sim: Math.round(proj.themes[themeId - 1]) })}
          action={<ScoringInfo />}>
          <div className="text-xs text-muted mb-2 hidden sm:grid grid-cols-[1fr_120px_96px] gap-3 px-1">
            <span>{t("planner.indicator")}</span><span>{t("planner.current")}</span><span className="text-right">{t("planner.target", { g: next ?? "A+" })}</span>
          </div>
          <ul className="divide-y divide-[var(--line)]">
            {themeInds.map((ind) => {
              const pos = CAT.index.get(ind.id)!; const v = u.ind[pos]; const pv = proj.ind[pos];
              const osr = ind.raw === "inr" ? osrPerHousehold(CAT, u.ind, u.baseInd, u.detail) : undefined;
              const date = u.detail && isRegistrySource(ind.sourceId) ? u.detail.dataFreshness[ind.sourceId] : undefined;
              const check = u.detail?.checks.find((c) => c.indicatorId === ind.id);
              return (
                <li key={ind.id} className="py-3 sm:grid sm:grid-cols-[1fr_120px_96px] sm:gap-3 sm:items-start">
                  <div className="min-w-0">
                    <div className="leading-snug">{ind.en}</div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      {ind.official ? <Chip tone="green">{t("planner.official")}</Chip> : <Chip>{t("planner.illustrativeName")}</Chip>}
                      <SourceChip name={sourceName(ind.sourceId)} date={date ?? undefined} />
                      <Link to={ind.module} className="text-xs text-blue hover:underline">{t("planner.module")}</Link>
                    </div>
                    {check && <div className="text-xs text-amber-ink mt-1.5">{t("planner.mismatch", { a: check.valueA, b: check.valueB })}</div>}
                  </div>
                  <div className="mt-2 sm:mt-0">
                    <div className="text-sm">{rawValue(ind, v, osr)}</div>
                    <div className="mt-1.5 flex items-center gap-2"><div className="flex-1"><Bar value={v} ghost={pv} tone={v >= 60 ? "green" : v >= 40 ? "amber" : "red"} height={6} /></div><span className="text-xs tabular w-6 text-right">{Math.round(v)}</span></div>
                  </div>
                  <div className="text-sm sm:text-right mt-1 sm:mt-0 text-muted tabular">
                    {v >= nextMin ? <span className="text-green inline-flex items-center gap-1"><Icon name="check" size={14} />{t("planner.atTarget")}</span> : <>+{Math.ceil(nextMin - v)} {t("planner.toTarget", { n: nextMin })}</>}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="lg:col-span-5" id="panel-actions" title={t("planner.library")} sub={t("planner.librarySub")}>
          <ul className="space-y-2">
            {themeActions.map((a) => {
              const isDone = done.has(a.id); const on = sel.includes(a.id);
              const gain = actionGain(CAT, u.ind, a.id);
              const missing = a.prerequisites.filter((p) => !done.has(p));
              return (
                <li key={a.id}>
                  <label className={cx("flex items-start gap-3 rounded-sm2 border p-3 cursor-pointer transition", isDone ? "hairline opacity-70 cursor-default" : on ? "border-green bg-green-soft/50" : "hairline hover:bg-track/40")}>
                    <input type="checkbox" className="mt-1 size-4 accent-[var(--green)] shrink-0" checked={isDone || on} disabled={isDone} onChange={() => toggle(a.id)} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="font-medium leading-snug" lang={s.lang === "as" ? "as" : undefined}>{title(a)}</span>
                        <span className="text-sm font-bold text-green tabular shrink-0">{isDone ? t("common.done") : gain > 0.01 ? `+${gain.toFixed(1)}` : "0"}</span>
                      </span>
                      <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted mt-1">
                        <span>{a.effort_days} {a.effort_days === 1 ? t("common.day") : t("common.days")}</span>
                        <span>{a.cost_inr ? fmtInr(a.cost_inr) : t("common.free")}</span>
                        <span>{t(`owner.${a.owner_role}`)}</span>
                        <span>{t(`evidence.${a.evidence}`)}</span>
                        {a.grant_link !== "none" && <span className="text-blue">{t(`grant.${a.grant_link}`)}</span>}
                      </span>
                      {missing.length > 0 && !isDone && <span className="block text-xs text-amber-ink mt-1">{t("planner.needs")} {missing.map((p) => title(CAT.actionById.get(p)!)).join(", ")}</span>}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="lg:col-span-12" id="panel-awards" title={t("planner.awards")} sub={t("planner.awardsSub", { band: AWARD_BAND })} action={<Why text={t("planner.whyAwards")} />}>
          <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {themes.map((x, i) => {
              const v = proj.themes[i]; const gap = AWARD_BAND - v;
              return (
                <div key={x.id}>
                  <div className="flex justify-between text-sm mb-1"><span className="truncate">{x.short}</span><span className="tabular text-muted">{gap <= 0 ? t("planner.inBand") : t("planner.gap", { n: Math.ceil(gap) })}</span></div>
                  <div className="relative"><Bar value={v} tone={gap <= 0 ? "green" : gap <= 10 ? "amber" : "blue"} height={6} />
                    <span className="absolute top-[-3px] h-3 w-px bg-ink/60" style={{ left: `${AWARD_BAND}%` }} aria-hidden /></div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </>
  );
}
