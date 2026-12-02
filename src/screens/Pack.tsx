// PAI data entry pack: a print view listing values to enter on the PAI portal.
import { Link } from "react-router-dom";
import { CAT, indicators, isRegistrySource, sourceName, themes } from "../data";
import { osrPerHousehold, rawValue } from "../data/derive";
import { useApp } from "../state/app";
import { useUnit } from "../state/useUnit";
import { fmtDate, TODAY_ISO } from "../lib/format";
import { Button, Honest, ScoringInfo } from "../components/ui";
import { Icon } from "../components/icons";

export default function Pack() {
  const { t } = useApp();
  const u = useUnit();
  const evidence = (id: string) => {
    const ind = indicators.find((i) => i.id === id)!;
    const a = CAT.actions.find((x) => x.indicator_ids.includes(id) && u.done.includes(x.id));
    return a ? `${t(`evidence.${a.evidence}`)}, ${a.id}` : ind.sourceId === "gp_records" ? "GP register" : "Source record";
  };
  return (
    <article className="card p-5 sm:p-8 print:shadow-none print:border-0">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-6 no-print">
        <Link to="/planner" className="inline-flex items-center gap-1 text-sm text-blue"><Icon name="chevronLeft" size={16} />{t("nav.planner")}</Link>
        <Button variant="primary" size="sm" onClick={() => window.print()}><Icon name="print" size={16} />{t("common.print")}</Button>
      </div>
      <header className="mb-6">
        <div className="text-sm text-muted">{t("pack.eyebrow")}</div>
        <h1 className="text-xl sm:text-2xl font-bold">{t("pack.title")}: {u.lite.name}</h1>
        <p className="text-sm text-muted mt-1">{u.district.name} · {u.block.name} · {t("pack.prepared")} {fmtDate(TODAY_ISO)} · {t("pack.fy")}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2"><Honest kind="illustrative">{t("pack.note")}</Honest><ScoringInfo /></div>
      </header>
      {themes.map((th) => (
        <section key={th.id} className="mb-6 break-inside-avoid">
          <h2 className="font-semibold mb-2">{th.id}. {th.en} <span className="text-muted font-normal tabular">· {Math.round(u.themes[th.id - 1])}</span></h2>
          <table className="w-full text-sm border-collapse">
            <thead><tr className="text-left text-muted border-b hairline">
              <th className="py-1.5 pr-3 font-medium">{t("planner.indicator")}</th>
              <th className="py-1.5 pr-3 font-medium w-[28%]">{t("pack.value")}</th>
              <th className="py-1.5 font-medium w-[26%] hidden sm:table-cell">{t("pack.evidence")}</th>
            </tr></thead>
            <tbody>
              {indicators.filter((i) => i.themeId === th.id).map((ind) => {
                const v = u.ind[CAT.index.get(ind.id)!];
                const osr = ind.raw === "inr" ? osrPerHousehold(CAT, u.ind, u.baseInd, u.detail) : undefined;
                const date = u.detail && isRegistrySource(ind.sourceId) ? u.detail.dataFreshness[ind.sourceId] : null;
                return (
                  <tr key={ind.id} className="border-b hairline align-top">
                    <td className="py-1.5 pr-3">{ind.en}{!ind.official && <span className="text-muted"> (illustrative)</span>}</td>
                    <td className="py-1.5 pr-3">{rawValue(ind, v, osr)}<div className="text-xs text-muted">{sourceName(ind.sourceId)}{date ? `, ${fmtDate(date)}` : ""}</div></td>
                    <td className="py-1.5 hidden sm:table-cell text-muted">{evidence(ind.id)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
      <p className="text-xs text-muted">{t("footer.disclaimer")}</p>
    </article>
  );
}
