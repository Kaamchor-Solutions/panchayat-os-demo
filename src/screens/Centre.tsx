// S13. Service Centre console: one Panchayat Service Centre per district (the District
// Panchayat Resource Centre function). Visit route, tickets, training, workload, devices.
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Bar as RBar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { blockById, details, districtById, facilitators, gpById } from "../data";
import { useApp } from "../state/app";
import { useFocusPanel } from "../lib/useFocus";
import { pilotDistrict } from "../state/roles";
import { daysSince, fmtDateShort, relDays } from "../lib/format";
import { Card, ChartSummary, Chip, Dot, PageHeader, StatTile, Why, cx } from "../components/ui";
import { useTokens } from "../components/charts";
import { Icon } from "../components/icons";

export default function Centre() {
  const { s, d, t } = useApp(); const nav = useNavigate(); const tok = useTokens();
  useFocusPanel(["panel"]);
  const districtId = pilotDistrict(s.regime); const district = districtById.get(districtId)!;
  const pilotIds = Object.keys(details).filter((id) => gpById.get(id)!.districtId === districtId);
  const myBlock = `${districtId}-b01`;
  const facs = facilitators.filter((f) => f.districtId === districtId);
  const open = (id: string) => { d({ type: "gp", id }); nav("/home"); };

  // Today's route: three GPs in the facilitator's block, hero first, then by open tickets and nearest deadline.
  const route = useMemo(() => {
    const ids = pilotIds.filter((id) => gpById.get(id)!.blockId === myBlock);
    const scoreOf = (id: string) => (id === s.gpId ? -100 : 0) - details[id].tickets.filter((x) => x.status !== "closed").length * 3 + Math.min(...details[id].deadlines.map((x) => daysSince(x.date) * -1)) / 10;
    return [...ids].sort((a, b) => scoreOf(a) - scoreOf(b)).slice(0, 3);
  }, [pilotIds, myBlock, s.gpId]);
  const purposes = [t("centre.p.water"), t("centre.p.accounts"), t("centre.p.training")];
  const tickets = pilotIds.flatMap((id) => details[id].tickets.filter((x) => x.status !== "closed").map((x) => ({ ...x, gp: id })));
  const noVisit = pilotIds.filter((id) => daysSince(details[id].lastVisit) > 30);
  const training = facs.reduce((a, f) => a + f.trainingsHeld, 0);
  const workload = facs.map((f) => ({ name: blockById.get(f.blockId)!.name.replace(" (illustrative)", "").replace("Development ", "").replace("Block ", "B"), visits: f.visitsThisMonth }));
  const wire = !!tok.wire;

  return (
    <>
      <PageHeader eyebrow={t("centre.eyebrow")} title={t("centre.title", { d: district.name })} sub={t("centre.sub")} right={<Why text={t("centre.why")} />} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <StatTile value={String(facs.length)} label={t("centre.facilitators")} />
        <StatTile value={String(tickets.length)} label={t("centre.openTickets")} tone={tickets.length > 10 ? "amber" : "green"} />
        <StatTile value={String(noVisit.length)} label={t("centre.noVisit")} tone={noVisit.length ? "amber" : "green"} />
        <StatTile value={String(training)} label={t("centre.training")} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-5" id="panel-route" title={t("centre.route")} sub={t("centre.routeSub")}>
          <ol className="relative">
            {route.map((id, i) => { const g = gpById.get(id)!; const det = details[id]; const ot = det.tickets.filter((x) => x.status !== "closed").length; return (
              <li key={id} className="flex gap-3 pb-4 last:pb-0">
                <div className="flex flex-col items-center"><span className="inline-flex size-7 items-center justify-center rounded-full bg-green text-card text-xs font-bold">{i + 1}</span>{i < route.length - 1 && <span className="flex-1 w-px bg-line mt-1" />}</div>
                <button onClick={() => open(id)} className="text-left flex-1 rounded-sm2 border hairline p-3 hover:bg-track/40">
                  <div className="flex justify-between gap-2"><span className="font-medium text-sm">{g.name}</span><span className="text-xs text-muted tabular">{["09:30", "12:00", "15:00"][i]}</span></div>
                  <div className="text-xs text-muted mt-0.5">{purposes[i]} · {[6, 11, 8][i]} km · {ot} {t("centre.ticketsShort")}</div>
                </button>
              </li>
            ); })}
          </ol>
          <p className="text-xs text-muted mt-3">{t("centre.offline")}</p>
        </Card>

        <Card className="lg:col-span-7" id="panel-tickets" title={t("centre.tickets")} sub={t("centre.ticketsSub")}>
          <ul className="divide-y divide-[var(--line)] max-h-[360px] overflow-auto scrollbar-thin">
            {tickets.map((x) => (
              <li key={x.id} className="flex items-center gap-3 py-2.5 text-sm">
                <Icon name={x.kind === "Device repair" ? "device" : x.kind === "Training" ? "people" : x.kind === "Grievance" ? "flag" : "keyboard"} size={17} className="text-muted shrink-0" />
                <span className="flex-1 min-w-0"><span className="block">{x.kind}</span><span className="text-xs text-muted truncate block">{gpById.get(x.gp)!.name} · {t("centre.opened")} {relDays(x.opened, t)}</span></span>
                <Chip tone={x.status === "open" ? "amber" : "blue"}>{x.status === "open" ? t("centre.status.open") : t("centre.status.progress")}</Chip>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-7" id="panel-workload" title={t("centre.workload")} sub={t("centre.workloadSub")}>
          <div className="h-60 -ml-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workload} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={tok.line} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: tok.muted }} tickLine={false} axisLine={{ stroke: tok.line }} interval={0} />
                <YAxis tick={{ fontSize: 11, fill: tok.muted }} tickLine={false} axisLine={false} width={28} />
                <Tooltip contentStyle={{ background: tok.card, border: `1px solid ${tok.line}`, borderRadius: 10, fontSize: 12, color: tok.ink }} />
                <RBar dataKey="visits" name={t("centre.visits")} fill={wire ? "transparent" : tok.green} stroke={wire ? tok.muted : undefined} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ChartSummary>{t("centre.workloadSummary", { min: Math.min(...workload.map((w) => w.visits)), max: Math.max(...workload.map((w) => w.visits)) })}</ChartSummary>
        </Card>

        <Card className="lg:col-span-5" id="panel-novisit" title={t("centre.noVisitTitle")}>
          {noVisit.length === 0 ? <p className="text-sm text-muted">{t("centre.allVisited")}</p> : (
            <ul className="divide-y divide-[var(--line)]">{noVisit.map((id) => (
              <li key={id}><button onClick={() => open(id)} className="w-full flex items-center justify-between gap-2 py-2 text-sm text-left hover:bg-track/40 rounded-sm2 px-1">
                <span>{gpById.get(id)!.name}</span><span className="text-amber-ink text-xs inline-flex items-center gap-1.5"><Dot tone="amber" />{t("centre.lastVisit")} {fmtDateShort(details[id].lastVisit)}</span>
              </button></li>
            ))}</ul>
          )}
        </Card>

        <Card className="lg:col-span-12" id="panel-devices" title={t("centre.devices")} sub={t("centre.devicesSub")}>
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-muted border-b hairline"><th className="py-2 pr-3 font-medium">{t("district.col.name")}</th><th className="py-2 px-2 font-medium">{t("centre.phone")}</th><th className="py-2 px-2 font-medium">{t("centre.tablet")}</th><th className="py-2 px-2 font-medium">{t("centre.wifi")}</th></tr></thead>
              <tbody>{pilotIds.map((id) => { const dv = details[id].devices; return (
                <tr key={id} className="border-b hairline last:border-0">
                  <td className="py-2 pr-3 whitespace-nowrap">{gpById.get(id)!.name}</td>
                  <td className="py-2 px-2"><Icon name={dv.phone ? "check" : "cross"} size={16} className={dv.phone ? "text-green" : "text-red"} /></td>
                  <td className="py-2 px-2"><Icon name={dv.tablet ? "check" : "cross"} size={16} className={dv.tablet ? "text-green" : "text-muted"} /></td>
                  <td className="py-2 px-2"><span className={cx("inline-flex items-center gap-1.5", dv.wifi === "none" && "text-amber-ink")}><Icon name="wifi" size={15} />{t(`centre.wifi.${dv.wifi}`)}</span></td>
                </tr>
              ); })}</tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
