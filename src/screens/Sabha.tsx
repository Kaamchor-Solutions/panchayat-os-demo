// S5. Gaon Sabha Kit (Village Council meeting in BTR): schedule, notice, attendance
// with live quorum, show-of-hands record, minutes, SHA-256 anchor, tracker, PAI validation, consent.
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CAT, actionById } from "../data";
import { pathToNextGrade } from "../engine/pai";
import { useApp, type SabhaDraft } from "../state/app";
import { useUnit } from "../state/useUnit";
import { useFocusPanel } from "../lib/useFocus";
import { sha256Sync } from "../lib/sha256";
import { fmtDate, daysUntil, TODAY_ISO } from "../lib/format";
import { UnitHeader } from "../components/pai";
import { Button, Card, CheckRow, Chip, Honest, Segmented, SourceChip, Term, Why, cx } from "../components/ui";
import { Icon } from "../components/icons";

export const SHOW_OF_HANDS = "Record of show of hands at an in-person meeting";

function addDays(iso: string, n: number) { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }

export default function Sabha() {
  const { s, d, t } = useApp();
  const u = useUnit();
  const [q] = useSearchParams();
  useFocusPanel(["step", "panel", "focus"]);
  const btr = u.lite.regime === "BTR";
  const det = u.detail;
  const voters = det?.voters ?? 3000;
  const quorum = Math.min(Math.ceil(voters / 10), 100);

  const defaults = useMemo<SabhaDraft>(() => {
    const path = pathToNextGrade(CAT, u.baseInd);
    const agenda = [
      t("sabha.item.validate"),
      ...path.actions.map((id) => actionById.get(id)!).filter((a) => a.evidence === "resolution" && a.id !== "A-G01" && a.id !== "A-G04").slice(0, 3).map((a) => a.title_en),
      t("sabha.item.water"),
      ...(btr && det?.consentPending ? [`${t("sabha.item.consent")}: ${det.consentPending}`] : []),
    ];
    return {
      date: det?.deadlines.find((x) => x.id === "sabha")?.date ?? addDays(TODAY_ISO, 9),
      venue: det?.sabhas[2]?.venue ?? "GP office hall", agenda,
      men: 0, women: 0, other: 0, votes: {}, minutes: "", paiValidated: false, consentRecorded: false, noticeSent: false, anchored: null,
    };
  }, [u.baseInd, det, btr, t]);
  const draft = s.sabha[u.id] ?? defaults;
  const set = (patch: Partial<SabhaDraft>) => d({ type: "sabha", gp: u.id, draft: { ...draft, ...patch } });

  const present = draft.men + draft.women + draft.other;
  const quorumMet = present >= quorum;
  const womenShare = present ? draft.women / present : 0;
  const [noticeLang, setNoticeLang] = useState<"en" | "as">(s.lang === "as" ? "as" : "en");

  const resolutions = draft.agenda.map((title, i) => {
    const v = draft.votes[i] ?? { for: 0, against: 0, abstain: 0 };
    const counted = v.for + v.against + v.abstain;
    const passed = quorumMet && v.for > present / 2;
    return { i, title, ...v, counted, passed };
  });

  const autoMinutes = useMemo(() => [
    `${t("nav.sabha")} of ${u.lite.name}, ${u.district.name}. Held on ${fmtDate(draft.date)} at ${draft.venue}.`,
    `Members present: ${present} (men ${draft.men}, women ${draft.women}, others ${draft.other}). Quorum required: ${quorum}. Quorum ${quorumMet ? "met" : "not met"}.`,
    ...resolutions.map((r) => `Item ${r.i + 1}: ${r.title}. Show of hands: for ${r.for}, against ${r.against}, abstain ${r.abstain}. ${r.passed ? "Passed" : quorumMet ? "Not passed" : "Not taken up"}.`),
    draft.paiValidated ? "The meeting reviewed and validated the PAI data for FY 2025-26." : "",
    btr && draft.consentRecorded ? `Community consent recorded for: ${det?.consentPending ?? "proposed project"}.` : "",
    "Recorded by show of hands at this in-person meeting.",
  ].filter(Boolean).join("\n"), [t, u.lite.name, u.district.name, draft, present, quorum, quorumMet, resolutions, btr, det]);
  const minutes = draft.minutes || autoMinutes;
  // Computed in this browser on every change (pure JS SHA-256, identical to Web Crypto output).
  const hash = useMemo(() => sha256Sync(minutes), [minutes]);
  useEffect(() => { if (draft.anchored === "pending") set({ anchored: hash }); });

  // Demo mode: fill in a completed in-person meeting for this unit.
  useEffect(() => {
    if (s.sabhaAutofill !== u.id) return;
    const men = Math.round(quorum * 0.64), women = Math.round(quorum * 0.44), other = 1, n = men + women + other;
    const votes: SabhaDraft["votes"] = {};
    draft.agenda.forEach((_, i) => { const f = Math.round(n * (0.72 - i * 0.03)); const a = Math.round((n - f) * 0.6); votes[i] = { for: f, against: a, abstain: n - f - a }; });
    d({ type: "sabha", gp: u.id, draft: { ...draft, men, women, other, votes, noticeSent: true, paiValidated: true, consentRecorded: btr, minutes: "", anchored: "pending" } });
    d({ type: "done", gp: u.id, ids: ["A-G01", "A-G04"] });
    d({ type: "sabhaAutofill", gp: null });
  }, [s.sabhaAutofill, u.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const changedSinceAnchor = draft.anchored && draft.anchored !== hash;

  // Deep link from the BTR demo step opens the consent panel.
  const consentFocus = q.get("consent") === "1";
  useEffect(() => { if (consentFocus) setTimeout(() => document.getElementById("panel-consent")?.scrollIntoView({ behavior: "smooth" }), 150); }, [consentFocus]);

  const validate = (on: boolean) => {
    set({ paiValidated: on });
    if (on && quorumMet) d({ type: "done", gp: u.id, ids: ["A-G01", "A-G04"] });
  };
  const notice = noticeLang === "as"
    ? `নমস্কাৰ। ${u.lite.name}ৰ ${t("nav.sabha")} ${fmtDate(draft.date)} তাৰিখে ${draft.venue}ত বহিব। বিষয়সমূহ: ${draft.agenda.length}টা, PAI তথ্য প্ৰমাণীকৰণ সহ। মহিলাসকলক বিশেষভাৱে আমন্ত্ৰণ জনোৱা হৈছে। সকলো ভোটাৰ আহিব।`
    : `Namaskar. The ${t("nav.sabha")} of ${u.lite.name} meets on ${fmtDate(draft.date)} at ${draft.venue}. Agenda: ${draft.agenda.length} items, including validation of PAI data. Women are especially invited. Every voter is welcome.`;
  const voice = noticeLang === "as"
    ? `এইটো ${u.lite.name}ৰ পৰা এটা বাৰ্তা। ${fmtDate(draft.date)} তাৰিখে ${t("nav.sabha")} বহিব। আপোনাৰ উপস্থিতিয়ে পঞ্চায়তৰ নম্বৰ বঢ়াব। সভালৈ আহক।`
    : `This is a message from ${u.lite.name}. The ${t("nav.sabha")} meets on ${fmtDate(draft.date)}. Your presence helps the panchayat's score. Please come.`;

  return (
    <>
      <UnitHeader unit={u} title={t("sabha.title")} />
      <p className="text-muted -mt-3 mb-5 max-w-3xl">{t("sabha.sub")} <Why text={t("sabha.why")} /></p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        {/* 1. Schedule */}
        <Card className="lg:col-span-6" id="panel-schedule" title={<Step n={1}>{t("sabha.schedule")}</Step>}>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-sm"><span className="text-muted">{t("sabha.date")}</span>
              <input type="date" value={draft.date} onChange={(e) => set({ date: e.target.value })} className="mt-1 w-full rounded-sm2 border hairline bg-card min-h-11 px-3" /></label>
            <label className="text-sm"><span className="text-muted">{t("sabha.venue")}</span>
              <input value={draft.venue} onChange={(e) => set({ venue: e.target.value })} className="mt-1 w-full rounded-sm2 border hairline bg-card min-h-11 px-3" /></label>
          </div>
          <p className="text-xs text-muted mt-2">{daysUntil(draft.date) >= 0 ? t("sabha.inDays", { n: daysUntil(draft.date) }) : ""}</p>
          <div className="text-sm font-semibold mt-3 mb-1">{t("sabha.agenda")}</div>
          <ol className="list-decimal pl-5 space-y-1 text-sm">{draft.agenda.map((a, i) => <li key={i}>{a}</li>)}</ol>
          <p className="text-xs text-muted mt-2">{t("sabha.agendaNote")}</p>
        </Card>

        {/* 2. Notice */}
        <Card className="lg:col-span-6" id="panel-notice" title={<Step n={2}>{t("sabha.notice")}</Step>}
          action={<Segmented label={t("top.language")} size="sm" value={noticeLang} onChange={setNoticeLang} options={[{ value: "en", label: "EN" }, { value: "as", label: <span lang="as">অসমীয়া</span> }]} />}>
          <div className="text-xs text-muted mb-1">{t("sabha.whatsapp")}</div>
          <div className="rounded-sm2 bg-green-soft p-3 text-sm leading-6" lang={noticeLang}>{notice}</div>
          <div className="text-xs text-muted mt-3 mb-1">{t("sabha.voice")}</div>
          <div className="rounded-sm2 bg-track p-3 text-sm leading-6" lang={noticeLang}>{voice}</div>
          {noticeLang === "as" && <p className="text-xs text-amber-ink mt-2">{t("top.translationDraft")}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => set({ noticeSent: true })} disabled={draft.noticeSent}><Icon name="send" size={16} />{draft.noticeSent ? t("sabha.queued") : t("sabha.send")}</Button>
            <Honest kind="simulated">{t("sabha.noSend")}</Honest>
          </div>
        </Card>

        {/* 3. Attendance and quorum */}
        <Card className="lg:col-span-6" id="panel-attendance" title={<Step n={3}>{t("sabha.attendance")}</Step>}
          action={<Button size="sm" variant="ghost" onClick={() => set({ men: Math.round(quorum * 0.62), women: Math.round(quorum * 0.44), other: 1 })}>{t("sabha.import")}</Button>}>
          <div className="grid grid-cols-3 gap-2">
            {(["men", "women", "other"] as const).map((k) => <Counter key={k} label={t(k === "other" ? "sabha.others" : `sabha.${k}`)} value={draft[k]} onChange={(v) => set({ [k]: v })} />)}
          </div>
          <div className={cx("mt-4 rounded-sm2 p-3 transition-colors", quorumMet ? "bg-green-soft" : "bg-amber-soft/70")} data-testid="quorum" aria-live="polite">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold inline-flex items-center gap-2">
                <Icon name={quorumMet ? "check" : "clock"} size={18} />{quorumMet ? t("sabha.quorumMet") : t("sabha.quorumNotMet")}
              </span>
              <span className="tabular text-sm">{present} / {quorum}</span>
            </div>
            <div className="h-2 mt-2 rounded-full bg-card/70 overflow-hidden"><div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.min(100, (present / quorum) * 100)}%`, background: quorumMet ? "var(--green)" : "var(--amber)" }} /></div>
            <p className="text-xs mt-2 text-muted">
              <Term def={t("sabha.quorumDef")}>{t("sabha.quorum")}</Term>: min(10% of {voters.toLocaleString("en-IN")} voters, 100) = {quorum}. {t("sabha.womenShare", { p: Math.round(womenShare * 100) })}
            </p>
          </div>
        </Card>

        {/* 4. Resolutions: show of hands */}
        <Card className="lg:col-span-6" id="panel-resolutions" title={<Step n={4}>{t("sabha.resolutions")}</Step>}>
          <div className="rounded-sm2 border border-brown/30 bg-brown-soft px-3 py-2 text-sm text-brown font-medium flex items-center gap-2 mb-3" data-testid="show-of-hands">
            <Icon name="hand" size={18} />{t("sabha.showOfHands")}
          </div>
          {!quorumMet && <p className="text-sm text-muted mb-2">{t("sabha.needQuorum")}</p>}
          <ul className="space-y-2">
            {resolutions.map((r) => (
              <li key={r.i} className="rounded-sm2 border hairline p-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-medium">{r.i + 1}. {r.title}</span>
                  {r.counted > 0 && <Chip tone={r.passed ? "green" : "amber"}>{r.passed ? t("sabha.passed") : t("sabha.notPassed")}</Chip>}
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {(["for", "against", "abstain"] as const).map((k) => (
                    <label key={k} className="text-xs text-muted">{t(`sabha.${k}`)}
                      <input type="number" min={0} inputMode="numeric" disabled={!quorumMet} value={draft.votes[r.i]?.[k] ?? 0}
                        onChange={(e) => set({ votes: { ...draft.votes, [r.i]: { ...(draft.votes[r.i] ?? { for: 0, against: 0, abstain: 0 }), [k]: Math.max(0, Number(e.target.value) || 0) } } })}
                        className="mt-0.5 w-full rounded-sm2 border hairline bg-card min-h-10 px-2 text-base text-ink tabular disabled:opacity-50" />
                    </label>
                  ))}
                </div>
                {quorumMet && r.counted === 0 && (
                  <button className="mt-2 text-xs text-blue hover:underline" onClick={() => { const f = Math.round(present * 0.7); const a = Math.round(present * 0.18); set({ votes: { ...draft.votes, [r.i]: { for: f, against: a, abstain: present - f - a } } }); }}>{t("sabha.fillCount")}</button>
                )}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted mt-2">{t("sabha.majorityNote")}</p>
        </Card>

        {/* 5. Minutes and anchor */}
        <Card className="lg:col-span-7" id="panel-minutes" title={<Step n={5}>{t("sabha.minutes")}</Step>}
          action={<SourceChip name="SabhaSaar" connected={false} />}>
          <p className="text-sm text-muted mb-2">{t("sabha.sabhasaar")}</p>
          <textarea value={minutes} onChange={(e) => set({ minutes: e.target.value })} rows={9} aria-label={t("sabha.minutes")}
            className="w-full rounded-sm2 border hairline bg-card p-3 text-sm leading-6 font-mono" />
          <div className="flex flex-wrap gap-2 mt-1">
            {draft.minutes && <button className="text-xs text-blue hover:underline" onClick={() => set({ minutes: "" })}>{t("sabha.regenerate")}</button>}
          </div>
        </Card>
        <Card className="lg:col-span-5" id="panel-anchor" title={<Step n={6}>{t("sabha.anchor")}</Step>} action={<Why text={t("sabha.whyAnchor")} />}>
          <div className="text-xs text-muted">{t("sabha.hashLabel")}</div>
          <div className="font-mono text-xs break-all mt-1 rounded-sm2 bg-track p-2.5" data-testid="minutes-hash">{hash}</div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {draft.anchored && !changedSinceAnchor ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-soft text-green px-3 py-1 text-sm font-semibold" data-testid="anchored"><Icon name="shield" size={16} />{t("sabha.anchored")}</span>
            ) : (
              <Button size="sm" variant="primary" onClick={() => set({ anchored: hash })} disabled={!hash}><Icon name="hash" size={16} />{changedSinceAnchor ? t("sabha.reanchor") : t("sabha.anchorButton")}</Button>
            )}
            <Honest kind="simulated">{t("sabha.noChain")}</Honest>
          </div>
          {changedSinceAnchor && <p className="text-xs text-amber-ink mt-2">{t("sabha.changed")}</p>}
        </Card>

        {/* 7. Tracker */}
        <Card className="lg:col-span-7" id="panel-tracker" title={<Step n={7}>{t("sabha.tracker")}</Step>}>
          {resolutions.filter((r) => r.passed).length === 0 ? <p className="text-sm text-muted">{t("sabha.trackerEmpty")}</p> : (
            <ul>{resolutions.filter((r) => r.passed).map((r, k) => (
              <CheckRow key={r.i} ok={null} label={r.title} detail={`${t("common.owner")}: ${k === 0 ? t("owner.president") : k % 2 ? t("owner.secretary") : t("owner.facilitator")}`} right={`${t("common.deadline")} ${fmtDate(addDays(draft.date, 14 + k * 7))}`} />
            ))}</ul>
          )}
        </Card>

        {/* 8. PAI validation */}
        <Card className="lg:col-span-5" id="panel-validate" title={<Step n={8}>{t("sabha.validation")}</Step>}>
          <label className={cx("flex items-start gap-3 rounded-sm2 border p-3 cursor-pointer", draft.paiValidated && quorumMet ? "border-green bg-green-soft" : "hairline")}>
            <input type="checkbox" className="mt-1 size-5 accent-[var(--green)]" checked={draft.paiValidated} disabled={!quorumMet} onChange={(e) => validate(e.target.checked)} data-testid="validate" />
            <span><span className="font-medium">{t("sabha.validateLabel")}</span><span className="block text-sm text-muted mt-0.5">{quorumMet ? t("sabha.validateNote") : t("sabha.needQuorum")}</span></span>
          </label>
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span className={cx("inline-block size-2.5 rounded-full", u.compliance.paiValidated ? "bg-green" : "bg-amber")} />
            {u.compliance.paiValidated ? t("sabha.statusValidated") : t("sabha.statusPending")}
          </div>
        </Card>

        {/* BTR consent record */}
        {btr && (
          <Card className="lg:col-span-12" id="panel-consent" title={t("sabha.consent")} sub={t("sabha.consentSub")} action={<Why text={t("sabha.whyConsent")} />}>
            <div className="rounded-sm2 border border-brown/30 bg-brown-soft px-3 py-2 text-sm text-brown font-medium flex items-center gap-2 mb-3">
              <Icon name="hand" size={18} />{t("sabha.showOfHands")}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-muted">{t("sabha.project")}</div>
                <div className="font-semibold mt-0.5">{det?.consentPending ?? t("sabha.noProject")}</div>
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <span className={cx("inline-block size-2.5 rounded-full", draft.consentRecorded ? "bg-green" : "bg-amber")} />
                  {draft.consentRecorded ? t("sabha.consentOnFile") : t("sabha.consentMissing")}
                </div>
              </div>
              <label className={cx("flex items-start gap-3 rounded-sm2 border p-3 cursor-pointer", draft.consentRecorded ? "border-green bg-green-soft" : "hairline")}>
                <input type="checkbox" className="mt-1 size-5 accent-[var(--green)]" checked={draft.consentRecorded} disabled={!quorumMet} onChange={(e) => set({ consentRecorded: e.target.checked })} data-testid="consent" />
                <span><span className="font-medium">{t("sabha.consentLabel")}</span><span className="block text-sm text-muted mt-0.5">{quorumMet ? t("sabha.consentNote") : t("sabha.needQuorum")}</span></span>
              </label>
            </div>
          </Card>
        )}

        {/* History */}
        {det && (
          <Card className="lg:col-span-12" id="panel-history" title={t("sabha.history")}>
            <ul>{[...det.sabhas].reverse().map((sb) => { const n = sb.attendance.men + sb.attendance.women + sb.attendance.other; return (
              <CheckRow key={sb.id} ok={sb.quorumMet} label={`${fmtDate(sb.date)} · ${sb.venue}`}
                detail={`${n} present, ${Math.round((sb.attendance.women / Math.max(1, n)) * 100)}% women · ${sb.resolutions.length} resolutions${btr ? ` · consent ${sb.consentRecord ? "recorded" : "none"}` : ""}`}
                right={sb.quorumMet ? t("sabha.quorumMet") : t("sabha.quorumNotMet")} />
            ); })}</ul>
          </Card>
        )}
      </div>
    </>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-2"><span className="inline-flex size-6 items-center justify-center rounded-full bg-track text-xs font-bold tabular">{n}</span>{children}</span>;
}

function Counter({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="rounded-sm2 border hairline p-2.5 sm:p-3 min-w-0">
      <div className="flex items-baseline justify-between gap-1">
        <span className="text-sm text-muted truncate">{label}</span>
        <button className="text-xs text-blue hover:underline min-h-6" onClick={() => onChange(value + 10)} aria-label={`${label} plus 10`}>+10</button>
      </div>
      <input type="number" min={0} inputMode="numeric" aria-label={label} value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="w-full text-center text-2xl font-bold tabular bg-transparent my-1 min-h-10" />
      <div className="grid grid-cols-2 gap-1.5">
        <button className="min-h-11 rounded-sm2 bg-track text-lg font-semibold" aria-label={`${label} minus 1`} onClick={() => onChange(Math.max(0, value - 1))}>−</button>
        <button className="min-h-11 rounded-sm2 bg-track text-lg font-semibold" aria-label={`${label} plus 1`} onClick={() => onChange(value + 1)}>+</button>
      </div>
    </div>
  );
}
