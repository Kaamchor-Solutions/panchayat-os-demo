// S3. GP Home (President and Secretary; phone-first).
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CAT, actionById, isStale, sourceById, sources } from "../data";
import { gradeOf, nextBestActions, pathToNextGrade, projectGP } from "../engine/pai";

const MONTH_DAYS = 22; // working days in a month
import { OSR_GROWTH_TARGET, OSR_TARGET } from "../data/derive";
import { useApp } from "../state/app";
import { useUnit } from "../state/useUnit";
import { useFocusPanel } from "../lib/useFocus";
import { fmtDate, relDays, daysUntil } from "../lib/format";
import { ActionCard, EvidenceModal, ScoreRing, ThemeBar, UnitHeader, gainOf } from "../components/pai";
import { Card, CheckRow, Chip, Delta, Dot, GradeChip, ScoringInfo, SourceChip, Why, cx } from "../components/ui";
import { Gauge } from "../components/Gauge";
import { Icon } from "../components/icons";

export default function GPHome() {
  const { s, t } = useApp();
  const u = useUnit();
  useFocusPanel();
  const [capture, setCapture] = useState<string | null>(null);

  // This month's plan = the path to the next grade from the seed state (so done actions stay
  // listed), cut to about one month of work.
  const fullPath = useMemo(() => pathToNextGrade(CAT, u.baseInd), [u.baseInd]);
  const plan = useMemo(() => {
    const ids: string[] = []; let days = 0;
    for (const id of fullPath.actions) { const e = actionById.get(id)!.effort_days; if (ids.length && days + e > MONTH_DAYS) break; ids.push(id); days += e; }
    const to = projectGP(CAT, u.baseInd, ids).composite;
    return { ...fullPath, actions: ids, totalDays: days, to, toGrade: gradeOf(to), reached: ids.length === fullPath.actions.length && fullPath.reached };
  }, [fullPath, u.baseInd]);
  const remaining = useMemo(() => pathToNextGrade(CAT, u.ind, u.done), [u.ind, u.done]);
  const planDelta = plan.to - plan.from;
  const week = useMemo(() => {
    const list = plan.actions.slice(0, 4);
    if (list.length < 4) list.push(...nextBestActions(CAT, u.baseInd, plan.actions, 4 - list.length).map((x) => x.id));
    return list;
  }, [plan, u.baseInd]);
  const gainsAtSeed = useMemo(() => {
    const out: Record<string, number> = {}; let cur = u.baseInd.slice();
    for (const id of week) { out[id] = gainOf(cur, id); const a = actionById.get(id)!; cur = cur.map((v, i) => (CAT.actionPos.get(id)!.includes(i) ? Math.min(100, v + a.delta_indicator) : v)); }
    return out;
  }, [week, u.baseInd]);
  const doneSet = new Set(u.done);
  const allWeekDone = week.every((id) => doneSet.has(id));
  const isSecretary = s.role === "secretary";

  const d = u.detail;
  const staleSources = d ? sources.filter((src) => !src.reference && src.access !== "planned" && isStale(d.dataFreshness[src.id])) : [];
  const notConnected = sources.filter((src) => src.access === "planned");

  const scoreCard = (
    <Card className="order-1" id="panel-score">
      <div className="flex flex-col sm:flex-row items-center gap-5">
        <ScoreRing value={u.composite} grade={u.grade} projected={remaining.reached || u.done.length ? Math.max(u.composite, remaining.to) : u.composite + planDelta} />
        <div className="min-w-0 w-full">
          <div className="flex items-center gap-1.5 text-sm text-muted">{t("home.composite")}<ScoringInfo /></div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2"><GradeChip grade={u.grade} size="lg" /></div>
          <div className="mt-3 text-[15px]">
            {allWeekDone && u.done.length ? (
              <span className="inline-flex items-center gap-1.5 text-green font-semibold"><Icon name="check" size={16} />{t("home.allDone")}</span>
            ) : (
              <span className="font-semibold text-green">{t("home.deltaIfDone", { n: `+${Math.round(Math.max(0, plan.to - u.composite))}` })}</span>
            )}
          </div>
          <p className="text-sm text-muted mt-1">{plan.reached
            ? t("home.monthPlan", { g: plan.toGrade, n: plan.actions.length, days: plan.totalDays })
            : t("home.monthPlanPartial", { n: plan.actions.length, days: plan.totalDays, g: fullPath.toGrade, total: fullPath.totalDays })}</p>
          <div className="mt-3 pt-3 border-t hairline flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
            <span>{t(u.lite.regime === "BTR" ? "home.baselineBTR" : "home.baseline")} <span className="tabular text-ink font-medium">{u.baseline.toFixed(1)}</span> ({u.baselineGrade})</span>
            <span>{t("home.sinceBaseline")} <Delta v={u.composite - u.baseline} /></span>
          </div>
        </div>
      </div>
    </Card>
  );

  const weekCard = (
    <Card className="order-2" id="panel-week" title={t("common.thisWeek")} sub={t("home.weekSub")}
      action={<Link to="/planner?path=next-grade" className="text-sm text-blue hover:underline whitespace-nowrap">{t("home.openPlanner")}</Link>}>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {week.map((id) => (
          <ActionCard key={id} action={actionById.get(id)!} gain={gainsAtSeed[id] ?? 0} done={doneSet.has(id)} onDone={() => setCapture(id)} />
        ))}
      </div>
    </Card>
  );

  const themesCard = (
    <Card className="order-3" id="panel-themes" title={t("home.themes")} sub={t("home.themesSub")} action={<ScoringInfo />}>
      <div className="-my-1">
        {u.themes.map((v, i) => (
          <ThemeBar key={i} themeId={i + 1} value={v} delta={v - u.seedThemes[i]} to={`/planner?theme=${i + 1}`} />
        ))}
      </div>
    </Card>
  );

  const deadlinesCard = d && (
    <Card className={isSecretary ? "order-0" : "order-4"} id="panel-deadlines" title={t("home.deadlines")}
      action={<Why text={t("home.whyDeadlines")} />}>
      <ul>
        {d.deadlines.map((dl) => {
          const days = daysUntil(dl.date);
          const doneNow = (dl.id === "plan" && u.compliance.planUploaded) || (dl.id === "accounts" && u.compliance.provisionalAccounts) || (dl.id === "pai" && u.compliance.paiValidated);
          return (
            <CheckRow key={dl.id} ok={doneNow ? true : null}
              label={<Link to={dl.module} className="hover:underline">{t(`deadline.${dl.id}`)}</Link>}
              detail={fmtDate(dl.date)}
              right={<span className={cx("inline-flex items-center gap-1.5", days <= 14 && !doneNow && "text-amber-ink font-medium")}>{days <= 14 && !doneNow && <Dot tone="amber" />}{relDays(dl.date, t)}</span>} />
          );
        })}
      </ul>
    </Card>
  );

  const grantCard = d && (
    <Card className="order-5" id="panel-grants" title={t("home.grant")} action={<Why text={t("home.whyGrant")} />}>
      <div className="text-sm font-semibold mb-1">{t("home.basicGrant")}</div>
      <ul className="mb-4">
        <CheckRow ok={u.compliance.provisionalAccounts} label={t("home.cond.provisional")} right={<Link to="/books" className="text-blue">{t("common.open")}</Link>} />
        <CheckRow ok={u.compliance.auditedAccounts} label={t("home.cond.audited")} />
        <CheckRow ok label={t("home.cond.elections")} detail={t("home.cond.stateLevel")} />
        <CheckRow ok label={t("home.cond.sfc")} detail={t("home.cond.stateLevel")} />
      </ul>
      <div className="text-sm font-semibold">{t("home.perfGrant")}</div>
      <Link to="/revenue" className="block mt-1 rounded-sm2 hover:bg-track/40">
        <Gauge value={u.compliance.osrPerHousehold} max={1600} target={OSR_TARGET} label={`Own revenue ₹${u.compliance.osrPerHousehold} per household against ₹1,200`} size={220} />
        <div className="text-center -mt-1">
          <span className="text-xl font-bold tabular">₹{u.compliance.osrPerHousehold.toLocaleString("en-IN")}</span>
          <span className="text-sm text-muted"> {t("home.perHousehold")}</span>
        </div>
        <p className="text-sm text-muted text-center mt-1">
          {u.compliance.osrOk ? (u.compliance.osrPerHousehold >= OSR_TARGET ? t("home.osrMet") : t("home.osrMetGrowth", { g: d.osr.growthPct })) : t("home.osrGap", { gap: `₹${(OSR_TARGET - u.compliance.osrPerHousehold).toLocaleString("en-IN")}`, g: d.osr.growthPct, target: OSR_GROWTH_TARGET })}
        </p>
      </Link>
    </Card>
  );

  const dataCard = d && (
    <Card className="order-6" id="panel-data" title={t("home.dataHealth")} sub={t("home.dataHealthSub")}>
      {staleSources.length === 0 ? <p className="text-sm text-muted">{t("home.allFresh")}</p> : (
        <div className="flex flex-wrap gap-1.5">
          {staleSources.map((src) => <SourceChip key={src.id} name={src.name} date={d.dataFreshness[src.id]} />)}
        </div>
      )}
      <div className="mt-3 text-sm text-muted">{t("home.notConnectedYet")}</div>
      <div className="flex flex-wrap gap-1.5 mt-1.5">
        {notConnected.map((src) => <SourceChip key={src.id} name={src.name} connected={false} />)}
      </div>
      {d.checks.length > 0 && (
        <div className="mt-4 rounded-sm2 bg-amber-soft/60 p-3 text-sm">
          <div className="flex items-center gap-2 font-semibold"><Dot tone="amber" />{t("home.dataCheck")}</div>
          {d.checks.map((c, i) => (
            <p key={i} className="mt-1">{sourceById.get(c.sourceA)?.name ?? c.sourceA} says {c.valueA}; {sourceById.get(c.sourceB)?.name ?? c.sourceB} says {c.valueB}. <span className="text-muted">{c.advice}</span></p>
          ))}
        </div>
      )}
    </Card>
  );

  return (
    <>
      <UnitHeader unit={u} title={u.lite.name} />
      {s.lang === "as" && <p className="text-xs text-amber-ink -mt-3 mb-4">{t("top.translationDraft")}</p>}
      {!d && <p className="text-sm text-muted -mt-2 mb-4 flex items-center gap-2"><Chip>{t("common.illustrative")}</Chip>{t("home.liteNote")}</p>}
      {/* Phone: one column ordered by role. Laptop: two columns (wrappers become flex columns). */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12 lg:items-start">
        <div className="contents lg:flex lg:flex-col lg:gap-4 lg:col-span-7">
          {scoreCard}{weekCard}{dataCard}
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-4 lg:col-span-5">
          {isSecretary ? <>{deadlinesCard}{themesCard}</> : <>{themesCard}{deadlinesCard}</>}{grantCard}
        </div>
      </div>
      <EvidenceModal unit={u} actionId={capture} onClose={() => setCapture(null)} />
    </>
  );
}
