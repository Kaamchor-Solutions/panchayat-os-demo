// S6. Plan Builder (GPDP): inputs from baseline gaps, weak themes, Sabha priorities
// and tied-grant rules; ranked works; budget envelope; draft in English and Assamese;
// "Prepare for eGramSwaraj" CSV preview.
import { useMemo, useState } from "react";
import { CAT, actions, indicators, themes } from "../data";
import { actionGain } from "../engine/pai";
import { useApp } from "../state/app";
import { useUnit } from "../state/useUnit";
import { fmtInr } from "../lib/format";
import { UnitHeader } from "../components/pai";
import { Bar, Button, Card, Chip, Honest, Segmented, Why } from "../components/ui";
import { Icon } from "../components/icons";

const TIED_THEMES = new Set([4, 5]); // sanitation, solid waste and water
const MIN_WORK_COST = 5000;

export default function PlanBuilder() {
  const { s, t } = useApp();
  const u = useUnit();
  const [lang, setLang] = useState<"en" | "as">(s.lang === "as" ? "as" : "en");
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const grant = u.detail?.expectedGrant ?? 1200000;
  const tiedBudget = grant * 0.8 * 0.5; const untiedBudget = grant * 0.8 * 0.5;

  const weakThemes = u.themes.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v).slice(0, 3);
  const gaps = indicators.map((d, i) => ({ d, v: u.ind[i] })).sort((a, b) => a.v - b.v).slice(0, 5);
  const priorities = u.detail?.sabhas[2]?.minutesText.split("\n").filter((l) => l.startsWith("Item")).map((l) => l.replace(/^Item \d+: /, "").replace(/\.$/, "")) ?? [];

  // Works = actions costing at least ₹5,000 (physical works and drives); ranked by composite points per lakh.
  const works = useMemo(() => actions.filter((a) => a.cost_inr >= MIN_WORK_COST && !u.done.includes(a.id))
    .map((a) => ({ a, gain: actionGain(CAT, u.ind, a.id), tied: TIED_THEMES.has(a.theme_id) || a.grant_link === "basic_tied" }))
    .filter((w) => w.gain > 0.05)
    .map((w) => ({ ...w, perLakh: w.gain / (w.a.cost_inr / 100000) }))
    .sort((x, y) => y.perLakh - x.perLakh).slice(0, 12), [u.ind, u.done]);
  const sel = picked ?? new Set(works.slice(0, 6).map((w) => w.a.id));
  const chosen = works.filter((w) => sel.has(w.a.id));
  const tiedUsed = chosen.filter((w) => w.tied).reduce((a, w) => a + w.a.cost_inr, 0);
  const untiedUsed = chosen.filter((w) => !w.tied).reduce((a, w) => a + w.a.cost_inr, 0);
  const toggle = (id: string) => { const n = new Set(sel); if (n.has(id)) n.delete(id); else n.add(id); setPicked(n); };

  const csv = ["work_code,work_name,theme,estimated_cost_inr,fund_source", ...chosen.map((w, i) => `GPDP-${String(i + 1).padStart(2, "0")},"${w.a.title_en}",${themes[w.a.theme_id - 1].short},${w.a.cost_inr},${w.tied ? "15FC/16FC tied" : "16FC untied"}`)].join("\n");
  const download = () => {
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = `${u.id}-gpdp-draft.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <UnitHeader unit={u} title={t("plan.title")} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-4" id="panel-inputs" title={t("plan.inputs")} action={<Why text={t("plan.why")} />}>
          <div className="text-sm font-semibold mb-1">{t("plan.weakThemes")}</div>
          <ul className="text-sm mb-3 space-y-0.5">{weakThemes.map((w) => <li key={w.i} className="flex justify-between"><span>{themes[w.i].en}</span><span className="tabular text-muted">{Math.round(w.v)}</span></li>)}</ul>
          <div className="text-sm font-semibold mb-1">{t("plan.gaps")}</div>
          <ul className="text-sm mb-3 space-y-0.5">{gaps.map((g) => <li key={g.d.id} className="flex justify-between gap-2"><span className="truncate">{g.d.en}</span><span className="tabular text-muted">{Math.round(g.v)}</span></li>)}</ul>
          <div className="text-sm font-semibold mb-1">{t("plan.priorities")}</div>
          <ul className="text-sm mb-3 list-disc pl-5">{priorities.length ? priorities.map((p) => <li key={p}>{p}</li>) : <li className="text-muted">{t("plan.noPriorities")}</li>}</ul>
          <div className="rounded-sm2 bg-blue-soft text-sm p-3">{t("plan.tiedRule")}</div>
        </Card>

        <Card className="lg:col-span-8" id="panel-works" title={t("plan.works")} sub={t("plan.worksSub")}>
          <ul className="space-y-2">
            {works.map((w, i) => (
              <li key={w.a.id}>
                <label className="flex items-start gap-3 rounded-sm2 border hairline p-3 cursor-pointer hover:bg-track/40">
                  <input type="checkbox" className="mt-1 size-4 accent-[var(--green)]" checked={sel.has(w.a.id)} onChange={() => toggle(w.a.id)} />
                  <span className="text-xs text-muted tabular w-5 mt-0.5">{i + 1}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-medium text-sm">{w.a.title_en}</span>
                    <span className="text-xs text-muted">{themes[w.a.theme_id - 1].short} · +{w.gain.toFixed(1)} {t("common.points")}</span>
                  </span>
                  <span className="text-right text-sm"><span className="block tabular">{fmtInr(w.a.cost_inr)}</span>{w.tied && <Chip tone="blue">{t("grant.basic_tied")}</Chip>}</span>
                </label>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-5" id="panel-envelope" title={t("plan.envelope")} sub={t("plan.envelopeSub", { g: fmtInr(grant) })}>
          {[{ k: "tied", used: tiedUsed, cap: tiedBudget }, { k: "untied", used: untiedUsed, cap: untiedBudget }].map((x) => (
            <div key={x.k} className="mb-3">
              <div className="flex justify-between text-sm mb-1"><span>{t(`plan.${x.k}`)}</span><span className="tabular">{fmtInr(x.used)} / {fmtInr(x.cap)}</span></div>
              <Bar value={x.used} max={x.cap} tone={x.used > x.cap ? "red" : "green"} />
              {x.used > x.cap && <p className="text-xs text-red mt-1">{t("plan.over")}</p>}
            </div>
          ))}
          <p className="text-xs text-muted">{t("books.noSalaries")} <Honest kind="synthetic">{t("plan.grantSynthetic")}</Honest></p>
        </Card>

        <Card className="lg:col-span-7" id="panel-draft" title={t("plan.draft")}
          action={<Segmented label={t("top.language")} size="sm" value={lang} onChange={setLang} options={[{ value: "en", label: "EN" }, { value: "as", label: <span lang="as">অসমীয়া</span> }]} />}>
          {lang === "en" ? (
            <div className="text-sm leading-6 space-y-2">
              <p>{u.lite.name} plans {chosen.length} works for 2027-28 at an estimated {fmtInr(tiedUsed + untiedUsed)}. The plan focuses on {weakThemes.map((w) => themes[w.i].short.toLowerCase()).join(", ")}, the three weakest PAI themes.</p>
              <p>Tied grant works ({fmtInr(tiedUsed)}) cover water, sanitation and solid waste. Untied works ({fmtInr(untiedUsed)}) cover the remaining priorities raised at the Gaon Sabha.</p>
            </div>
          ) : (
            <div className="text-sm leading-7 space-y-2" lang="as">
              <p>{u.lite.name}এ ২০২৭-২৮ বৰ্ষৰ বাবে {chosen.length}টা কামৰ পৰিকল্পনা কৰিছে, আনুমানিক খৰচ {fmtInr(tiedUsed + untiedUsed)}। পৰিকল্পনাত PAIৰ আটাইতকৈ দুৰ্বল তিনিটা বিষয়ত গুৰুত্ব দিয়া হৈছে।</p>
              <p>বান্ধ খোৱা অনুদানৰ কামবোৰে ({fmtInr(tiedUsed)}) পানী, অনাময় আৰু আৱৰ্জনা ব্যৱস্থাপনা সামৰে। বাকী কামবোৰ গাঁও সভাত উঠা অগ্ৰাধিকাৰৰ বাবে।</p>
              <p className="text-xs text-amber-ink">{t("top.translationDraft")}</p>
            </div>
          )}
          <div className="mt-4">
            <div className="flex items-center justify-between gap-2 mb-1.5"><span className="text-sm font-semibold">{t("plan.export")}</span>
              <Button size="sm" onClick={download}><Icon name="download" size={16} />{t("plan.download")}</Button></div>
            <pre className="text-xs font-mono bg-track rounded-sm2 p-3 overflow-x-auto scrollbar-thin max-h-48">{csv}</pre>
            <p className="text-xs text-muted mt-1">{t("plan.exportNote")}</p>
          </div>
        </Card>
      </div>
    </>
  );
}
