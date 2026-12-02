// S8. Revenue Register (own-source revenue): OSR gauge with the ₹1,200 line and the
// growth alternative, registers, leases, collection drive planner, UPI receipt picture.
import { useMemo, useState } from "react";
import { useApp } from "../state/app";
import { useUnit } from "../state/useUnit";
import { OSR_GROWTH_TARGET, OSR_TARGET } from "../data/derive";
import { useFocusPanel } from "../lib/useFocus";
import { TODAY, fmtDate, fmtInr, fmtNum, relDays, TODAY_ISO } from "../lib/format";
import { UnitHeader } from "../components/pai";
import { Bar, Card, ChartSummary, Chip, Honest, SourceChip, StatTile, Why } from "../components/ui";
import { Gauge } from "../components/Gauge";
import { Icon } from "../components/icons";
import { LiteNotice } from "./Books";

// Illustrative yields for the collection drive planner.
const COLLECTION_UPLIFT = 0.6;           // share of the uncollected demand a door-to-door drive recovers
const YIELD_PER_NEW_ASSESSMENT = 600;    // ₹ a year per newly assessed property
const YIELD_PER_TRADE_LICENCE = 1200;    // ₹ a year per new trade licence
const LEASE_UPLIFT = 0.1;                // higher bids from renewing leases on time

export default function Revenue() {
  const { t } = useApp();
  const u = useUnit();
  useFocusPanel(["panel"]);
  const det = u.detail;
  const [target, setTarget] = useState(OSR_TARGET);
  const osr = u.compliance.osrPerHousehold;

  const drive = useMemo(() => {
    if (!det) return null;
    const hh = det.households;
    const need = Math.max(0, (target - osr) * hh);
    // Levers in order of effort: collect existing demand, renew leases, new licences, new assessments.
    let left = need;
    const take = (max: number) => { const v = Math.min(left, Math.max(0, max)); left -= v; return v; };
    const fromCollection = take((det.osr.demand - det.osr.collection) * COLLECTION_UPLIFT);
    const fromLeases = take(det.osr.leases.reduce((a, l) => a + l.annualValue * l.gpShare, 0) * LEASE_UPLIFT);
    const licences = Math.min(det.osr.tradeLicencesTotal - det.osr.tradeLicences, Math.ceil(left / YIELD_PER_TRADE_LICENCE));
    const fromLicences = take(licences * YIELD_PER_TRADE_LICENCE);
    const newAssessments = Math.min(det.osr.propertiesTotal - det.osr.propertiesAssessed, Math.ceil(left / YIELD_PER_NEW_ASSESSMENT));
    const fromNew = take(newAssessments * YIELD_PER_NEW_ASSESSMENT);
    const reach = need - left;
    const visits = Math.min(hh, newAssessments + Math.round(((det.osr.demand - det.osr.collection) / Math.max(1, det.osr.demand)) * hh));
    return { need, newAssessments, licences, fromCollection, fromLeases, fromLicences, fromNew, visits, reach, perHH: osr + reach / hh, weeks: Math.ceil(visits / 120), short: left };
  }, [det, target, osr]);

  if (!det) return <><UnitHeader unit={u} title={t("revenue.title")} /><LiteNotice /></>;
  const leaseTotal = det.osr.leases.reduce((a, l) => a + l.annualValue * l.gpShare, 0);

  return (
    <>
      <UnitHeader unit={u} title={t("revenue.title")} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-5" id="panel-gauge" title={t("revenue.osr")} action={<Why text={t("revenue.why")} />}>
          <Gauge value={osr} max={1600} target={OSR_TARGET} label={`Own revenue ₹${osr} per household against ₹1,200`} size={260} />
          <div className="text-center -mt-1">
            <div className="text-3xl font-bold tabular">₹{fmtNum(osr)}</div>
            <div className="text-sm text-muted">{t("revenue.perHousehold")}</div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
            <div className="rounded-sm2 bg-track/60 p-3">
              <div className="text-muted">{t("revenue.lineRoute")}</div>
              <div className="font-semibold mt-0.5">{osr >= OSR_TARGET ? t("revenue.met") : t("revenue.short", { n: `₹${fmtNum(OSR_TARGET - osr)}` })}</div>
            </div>
            <div className="rounded-sm2 bg-track/60 p-3">
              <div className="text-muted">{t("revenue.growthRoute")}</div>
              <div className="font-semibold mt-0.5">{det.osr.growthPct}% {t("revenue.vs")} {OSR_GROWTH_TARGET}%</div>
              <div className="mt-1.5"><Bar value={Math.max(0, det.osr.growthPct)} max={20} tone={det.osr.growthPct >= OSR_GROWTH_TARGET ? "green" : "amber"} height={5} /></div>
            </div>
          </div>
          <ChartSummary>{t("revenue.summary", { now: fmtNum(osr), last: fmtNum(det.osr.lastYearPerHousehold), g: det.osr.growthPct })}</ChartSummary>
          <div className="mt-2 flex flex-wrap gap-1.5"><SourceChip name="eGramSwaraj" date={det.dataFreshness.egramswaraj} /><Chip>{t("revenue.growthAssumption")}</Chip></div>
        </Card>

        <div className="lg:col-span-7 grid gap-3 grid-cols-2">
          <StatTile value={`${fmtNum(det.osr.propertiesAssessed)} / ${fmtNum(det.osr.propertiesTotal)}`} label={t("revenue.properties")}>
            <div className="mt-2"><Bar value={det.osr.propertiesAssessed} max={det.osr.propertiesTotal} tone="blue" height={5} /></div>
          </StatTile>
          <StatTile value={`${det.osr.tradeLicences} / ${det.osr.tradeLicencesTotal}`} label={t("revenue.trade")}>
            <div className="mt-2"><Bar value={det.osr.tradeLicences} max={det.osr.tradeLicencesTotal} tone="blue" height={5} /></div>
          </StatTile>
          <StatTile value={fmtInr(det.osr.demand)} label={t("revenue.demand")} />
          <StatTile value={fmtInr(det.osr.collection)} label={t("revenue.collection")} sub={`${Math.round((det.osr.collection / det.osr.demand) * 100)}% ${t("revenue.ofDemand")}`} />
          <Card className="col-span-2" id="panel-leases" title={t("revenue.leases")} sub={t("revenue.leasesSub")}>
            <ul className="divide-y divide-[var(--line)]">
              {det.osr.leases.map((l) => (
                <li key={l.name} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1"><span className="block font-medium">{l.name}</span><span className="text-xs text-muted">{t("revenue.renewal")} {fmtDate(l.dueDate)} · {relDays(l.dueDate, t)}</span></span>
                  <span className="text-right"><span className="block tabular">{fmtInr(l.annualValue)}</span><span className="text-xs text-muted">{t("revenue.gpShare")} {fmtInr(l.annualValue * l.gpShare)}</span></span>
                </li>
              ))}
            </ul>
            <p className="text-sm mt-2">{t("revenue.leaseTotal", { v: fmtInr(leaseTotal) })}</p>
          </Card>
        </div>

        <Card className="lg:col-span-7" id="panel-drive" title={t("revenue.drive")} sub={t("revenue.driveSub")}>
          <label className="block text-sm">
            <span className="flex justify-between"><span className="text-muted">{t("revenue.target")}</span><span className="font-semibold tabular">₹{fmtNum(target)}</span></span>
            <input type="range" min={Math.max(200, Math.ceil(osr / 50) * 50)} max={1600} step={50} value={target} onChange={(e) => setTarget(Number(e.target.value))} className="w-full accent-[var(--green)] mt-2" />
          </label>
          {drive && (
            <div className="grid sm:grid-cols-3 gap-3 mt-4">
              <StatTile value={fmtNum(drive.visits)} label={t("revenue.households")} />
              <StatTile value={fmtNum(drive.newAssessments)} label={t("revenue.newAssess")} />
              <StatTile value={`₹${fmtNum(Math.round(drive.perHH))}`} label={t("revenue.expected")} tone={drive.perHH >= OSR_TARGET ? "green" : "amber"} />
            </div>
          )}
          {drive && (
            <ul className="mt-4 text-sm divide-y divide-[var(--line)]">
              {[[t("revenue.lever.collection"), drive.fromCollection], [t("revenue.lever.leases"), drive.fromLeases], [`${t("revenue.lever.licences")} (${drive.licences})`, drive.fromLicences], [`${t("revenue.lever.assess")} (${drive.newAssessments})`, drive.fromNew]].map(([k, v]) => (
                <li key={k as string} className="flex justify-between py-1.5"><span className="text-muted">{k}</span><span className="tabular">{fmtInr(Math.round(v as number))}</span></li>
              ))}
            </ul>
          )}
          {drive && <ChartSummary>{drive.short > 1 ? t("revenue.driveShort", { need: fmtInr(drive.need), s: fmtInr(Math.round(drive.short)) }) : t("revenue.driveSummary", { need: fmtInr(drive.need), w: drive.weeks })}</ChartSummary>}
          <div className="mt-2"><Honest kind="illustrative">{t("revenue.driveNote")}</Honest></div>
        </Card>

        <Card className="lg:col-span-5" id="panel-upi" title={t("revenue.receipt")} action={<Honest kind="simulated">{t("revenue.pictureOnly")}</Honest>}>
          <div className="mx-auto max-w-[300px] rounded-[18px] border hairline bg-bg p-5 text-center" aria-label="Simulated payment receipt">
            <div className="mx-auto size-12 rounded-full bg-green-soft text-green flex items-center justify-center"><Icon name="check" size={26} strokeWidth={2.4} /></div>
            <div className="text-sm text-muted mt-3">{t("revenue.paid")}</div>
            <div className="text-3xl font-bold tabular mt-1">₹460</div>
            <div className="text-sm mt-1">{u.lite.name}</div>
            <dl className="text-xs text-left mt-4 space-y-1.5 border-t hairline pt-3">
              <div className="flex justify-between"><dt className="text-muted">{t("revenue.for")}</dt><dd>Property tax 2026-27</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{t("revenue.holding")}</dt><dd className="font-mono">H-0000-DEMO</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{t("revenue.ref")}</dt><dd className="font-mono">SIM{TODAY.getFullYear()}0001</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{t("revenue.dateLabel")}</dt><dd>{fmtDate(TODAY_ISO)}</dd></div>
            </dl>
            <div className="mt-3 text-[11px] text-muted">{t("revenue.receiptNote")}</div>
          </div>
        </Card>
      </div>
    </>
  );
}
