// S7. Books Desk: receipts and payments (mirrored from eGramSwaraj and PFMS),
// month-end close, audit objections (AuditOnline), 16th FC basic grant conditions.
import { useState } from "react";
import { Bar as RBar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApp } from "../state/app";
import { useUnit } from "../state/useUnit";
import { useFocusPanel } from "../lib/useFocus";
import { fmtDate, fmtInr } from "../lib/format";
import { UnitHeader } from "../components/pai";
import { Button, Card, ChartSummary, CheckRow, Chip, SourceChip, StatTile, Why } from "../components/ui";
import { useTokens } from "../components/charts";
import { Icon } from "../components/icons";

export function LiteNotice() {
  const { t } = useApp();
  return <Card><p className="text-muted">{t("home.liteNote")}</p></Card>;
}

export default function Books() {
  const { d, t } = useApp();
  const u = useUnit(); const tok = useTokens();
  useFocusPanel(["panel"]);
  const det = u.detail;
  const [close, setClose] = useState(() => det?.monthClose ?? []);
  if (!det) return <><UnitHeader unit={u} title={t("books.title")} /><LiteNotice /></>;

  const rec = det.ledger.reduce((a, m) => a + m.receipts, 0); const pay = det.ledger.reduce((a, m) => a + m.payments, 0);
  const wire = !!tok.wire;
  const open = det.audit.filter((a) => a.status !== "settled");
  const basic = det.expectedGrant * 0.8; const perf = det.expectedGrant * 0.2;
  const markDone = (ids: string[]) => d({ type: "done", gp: u.id, ids });

  return (
    <>
      <UnitHeader unit={u} title={t("books.title")} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-5" id="panel-conditions" title={t("books.conditions")} sub={t("books.conditionsSub")} action={<Why text={t("home.whyGrant")} />}>
          <ul>
            <CheckRow ok={u.compliance.provisionalAccounts} label={t("home.cond.provisional")}
              right={!u.compliance.provisionalAccounts && <Button size="sm" onClick={() => markDone(["A-G02"])}>{t("books.publish")}</Button>} />
            <CheckRow ok={u.compliance.auditedAccounts} label={t("home.cond.audited")}
              right={!u.compliance.auditedAccounts && <Button size="sm" disabled={!u.compliance.provisionalAccounts} onClick={() => markDone(["A-G09"])}>{t("books.publish")}</Button>} />
            <CheckRow ok label={t("home.cond.elections")} detail={t("home.cond.stateLevel")} />
            <CheckRow ok label={t("home.cond.sfc")} detail={t("home.cond.stateLevel")} />
          </ul>
          <div className="mt-4 rounded-sm2 bg-track/60 p-3 text-sm">
            <div className="font-semibold mb-2">{t("books.envelope")}</div>
            <div className="flex h-6 rounded-sm2 overflow-hidden text-[11px] font-semibold text-card">
              <div className="flex items-center justify-center" style={{ width: "40%", background: "var(--blue)" }}>{t("books.tied")}</div>
              <div className="flex items-center justify-center" style={{ width: "40%", background: "var(--green)" }}>{t("books.untied")}</div>
              <div className="flex items-center justify-center" style={{ width: "20%", background: "var(--brown)" }}>{t("books.perf")}</div>
            </div>
            <p className="text-xs text-muted mt-2">{t("books.envelopeNote", { basic: fmtInr(basic), perf: fmtInr(perf) })}</p>
            <p className="text-xs mt-1 font-medium">{t("books.noSalaries")}</p>
          </div>
        </Card>

        <Card className="lg:col-span-7" id="panel-ledger" title={t("books.ledger")} sub={t("books.ledgerSub")}
          action={<div className="flex flex-wrap gap-1.5 justify-end"><SourceChip name="eGramSwaraj" date={det.dataFreshness.egramswaraj} /><SourceChip name="PFMS" date={det.dataFreshness.pfms} /></div>}>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <StatTile value={fmtInr(rec)} label={t("books.receipts")} tone="green" />
            <StatTile value={fmtInr(pay)} label={t("books.payments")} tone="blue" />
          </div>
          <div className="h-52 -ml-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={det.ledger} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={tok.line} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: tok.muted }} tickLine={false} axisLine={{ stroke: tok.line }} />
                <YAxis tick={{ fontSize: 11, fill: tok.muted }} tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `${Math.round(v / 100000)}L`} />
                <Tooltip formatter={(v) => fmtInr(Number(v))} contentStyle={{ background: tok.card, border: `1px solid ${tok.line}`, borderRadius: 10, fontSize: 12, color: tok.ink }} />
                <RBar dataKey="receipts" name={t("books.receipts")} fill={wire ? "transparent" : tok.green} stroke={wire ? tok.muted : undefined} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <RBar dataKey="payments" name={t("books.payments")} fill={wire ? "transparent" : tok.blue} stroke={wire ? tok.muted : undefined} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ChartSummary>{t("books.ledgerSummary", { r: fmtInr(rec), p: fmtInr(pay) })}</ChartSummary>
        </Card>

        <Card className="lg:col-span-5" id="panel-close" title={t("books.close")} sub={t("books.closeSub", { n: close.filter((c) => c.done).length, total: close.length })}>
          <ul>
            {close.map((c, i) => (
              <li key={c.item} className="flex items-center gap-3 py-2 border-b hairline last:border-0">
                <input id={`close-${i}`} type="checkbox" className="size-5 accent-[var(--green)]" checked={c.done} onChange={() => setClose(close.map((x, k) => (k === i ? { ...x, done: !x.done } : x)))} />
                <label htmlFor={`close-${i}`} className="text-sm flex-1 min-h-8 flex items-center cursor-pointer">{c.item}</label>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-7" id="panel-audit" title={t("books.audit")} sub={t("books.auditSub", { n: open.length })} action={<SourceChip name="AuditOnline" connected={false} />}>
          {det.audit.length === 0 ? <p className="text-sm text-muted">{t("books.noAudit")}</p> : (
            <ul className="divide-y divide-[var(--line)]">
              {det.audit.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <Icon name="doc" size={18} className="text-muted shrink-0" />
                  <span className="min-w-0 flex-1"><span className="block">{a.para}</span><span className="text-xs text-muted">{t("books.raised")} {fmtDate(a.raised)} · {fmtInr(a.amount)}</span></span>
                  <Chip tone={a.status === "settled" ? "green" : a.status === "replied" ? "blue" : "amber"}>{t(`books.status.${a.status}`)}</Chip>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted mt-2">{t("books.auditNote")}</p>
        </Card>
      </div>
    </>
  );
}
