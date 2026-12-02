// S10. Assets and Works: asset list (photo, GPS, condition, last maintenance) and works in progress.
import { themes } from "../data";
import { useApp } from "../state/app";
import { useUnit } from "../state/useUnit";
import { daysSince, fmtDate, fmtInr } from "../lib/format";
import { UnitHeader } from "../components/pai";
import { Bar, Card, Chip, Honest, StatTile, cx } from "../components/ui";
import { Icon } from "../components/icons";
import { LiteNotice } from "./Books";

function Condition({ v }: { v: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Condition ${v} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={cx("h-2 w-3 rounded-[2px]", i <= v ? (v <= 2 ? "bg-red" : v === 3 ? "bg-amber" : "bg-green") : "bg-track")} />)}
    </span>
  );
}

export default function Assets() {
  const { t } = useApp();
  const u = useUnit();
  const det = u.detail;
  if (!det) return <><UnitHeader unit={u} title={t("assets.title")} /><LiteNotice /></>;
  const poor = det.assets.filter((a) => a.condition <= 2).length;
  const overdue = det.assets.filter((a) => daysSince(a.lastMaintained) > 365).length;
  const spent = det.works.reduce((a, w) => a + w.spent, 0); const budget = det.works.reduce((a, w) => a + w.budget, 0);
  return (
    <>
      <UnitHeader unit={u} title={t("assets.title")} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatTile value={String(det.assets.length)} label={t("assets.count")} />
        <StatTile value={String(poor)} label={t("assets.poor")} tone={poor ? "red" : "green"} />
        <StatTile value={String(overdue)} label={t("assets.overdue")} tone={overdue ? "amber" : "green"} />
        <StatTile value={fmtInr(spent)} label={t("assets.spent", { b: fmtInr(budget) })} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-7" id="panel-assets" title={t("assets.list")} sub={t("assets.listSub")} action={<Honest kind="simulated">{t("assets.photos")}</Honest>}>
          <ul className="divide-y divide-[var(--line)]">
            {det.assets.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-3">
                <div className="size-14 shrink-0 rounded-sm2 bg-track flex items-center justify-center text-muted" aria-hidden="true"><Icon name={a.type.includes("water") || a.type.includes("well") || a.type === "Pond" ? "water" : "assets"} size={22} /></div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-sm truncate">{a.name}</div>
                  <div className="text-xs text-muted mt-0.5 font-mono">{a.lat.toFixed(4)} N, {a.lng.toFixed(4)} E</div>
                  <div className="text-xs text-muted mt-0.5">{t("assets.maintained")} {fmtDate(a.lastMaintained)}{daysSince(a.lastMaintained) > 365 && <span className="text-amber-ink"> · {t("assets.overdueShort")}</span>}</div>
                </div>
                <div className="text-right shrink-0"><Condition v={a.condition} /><div className="text-xs text-muted mt-1">{themes[a.themeId - 1].short}</div></div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted mt-2">{t("assets.gpsNote")}</p>
        </Card>
        <Card className="lg:col-span-5" id="panel-works" title={t("assets.works")} sub={t("assets.worksSub")}>
          <ul className="space-y-3">
            {det.works.map((w) => (
              <li key={w.id} className="rounded-sm2 border hairline p-3">
                <div className="flex items-start justify-between gap-2"><span className="font-medium text-sm">{w.name}</span><Chip tone={w.stage === "Completed" ? "green" : w.stage === "Sanctioned" ? "neutral" : "blue"}>{w.stage}</Chip></div>
                <div className="mt-2"><Bar value={w.spent} max={w.budget} tone="blue" height={6} /></div>
                <div className="flex justify-between text-xs text-muted mt-1"><span>{fmtInr(w.spent)} {t("assets.of")} {fmtInr(w.budget)}</span><span>{themes[w.themeId - 1].short}</span></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
