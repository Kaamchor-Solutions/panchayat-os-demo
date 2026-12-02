// S11. Data Sources hub: every source in the seed registry, with
// owner, access route, direction, last sync, coverage and licence.
import { sources } from "../data";
import { freshnessShares } from "../data/stats";
import { useApp } from "../state/app";
import { useFocusPanel } from "../lib/useFocus";
import { useUnit } from "../state/useUnit";
import { fmtDateShort, pct } from "../lib/format";
import { Card, Chip, Honest, PageHeader, Dot } from "../components/ui";
import { Icon } from "../components/icons";
import { isStale } from "../data";

// How the product would use each system in production (01-context.md).
const DIRECTION: Record<string, "read" | "push" | "link" | "spine" | "own"> = {
  egramswaraj: "read", pfms: "read", auditonline: "read", pai: "read", nirnay: "push", sabhasaar: "link", meripanchayat: "link",
  lgd: "spine", census2011: "read", antyodaya: "read", jjm: "read", sbmg: "read", asdma: "read", nrega_history: "read",
  bhuvan: "link", sentinel: "read", field_baseline: "own", evidence_capture: "own",
};
const ACCESS_TONE = { api: "green", public_report: "blue", manual: "brown", planned: "neutral" } as const;

export default function Sources() {
  const { s, t } = useApp();
  const u = useUnit();
  useFocusPanel(["panel"]);
  const shares = new Map(freshnessShares(s.regime).map((x) => [x.id, x]));
  return (
    <>
      <PageHeader eyebrow={t("sources.eyebrow")} title={t("sources.title")} sub={t("sources.sub")}
        right={<Honest kind="synthetic">{t("sources.allSynthetic")}</Honest>} />
      <Card className="mb-4" id="panel-legend" title={t("sources.legend")}>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          {(["api", "public_report", "manual", "planned"] as const).map((k) => (
            <div key={k}><dt><Chip tone={ACCESS_TONE[k]}>{t(`sources.access.${k}`)}</Chip></dt><dd className="text-muted mt-1">{t(`sources.accessDef.${k}`)}</dd></div>
          ))}
        </dl>
        <p className="text-sm mt-4"><span className="font-semibold">{t("sources.liveMeans")}</span> {t("sources.liveMeansText")}</p>
      </Card>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" id="panel-tiles">
        {sources.map((src) => {
          const sh = shares.get(src.id); const date = u.detail?.dataFreshness[src.id];
          const dir = DIRECTION[src.id] ?? "read";
          return (
            <li key={src.id} className="card p-4 flex flex-col" data-testid="source-tile">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><div className="font-semibold leading-snug">{src.name}</div><div className="text-xs text-muted mt-0.5">{src.owner}</div></div>
                <Chip tone={ACCESS_TONE[src.access]}>{t(`sources.access.${src.access}`)}</Chip>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                <div><dt className="text-xs text-muted">{t("sources.direction")}</dt><dd className="inline-flex items-center gap-1"><Icon name={dir === "push" ? "send" : dir === "link" ? "link" : dir === "spine" ? "hash" : dir === "own" ? "leaf" : "download"} size={14} />{t(`sources.dir.${dir}`)}</dd></div>
                <div><dt className="text-xs text-muted">{t("sources.granularity")}</dt><dd className="truncate" title={src.granularity}>{src.granularity}</dd></div>
                <div><dt className="text-xs text-muted">{t("sources.lastSync")}</dt><dd className="inline-flex items-center gap-1.5">
                  {src.access === "planned" ? <><Dot tone="muted" />{t("common.notConnected")}</> : date ? <><Dot tone={isStale(date) && !src.reference ? "amber" : "green"} />{fmtDateShort(date)}</> : <span className="text-muted">{t("sources.pilotOnly")}</span>}
                </dd></div>
                <div><dt className="text-xs text-muted">{t("sources.coverage")}</dt><dd className="tabular">{sh?.kind === "live" ? `${pct(sh.share ?? 0)} ${t("sources.fresh")}` : sh?.kind === "reference" ? t("state.reference") : t("common.notConnected")}</dd></div>
              </dl>
              <div className="mt-3 pt-3 border-t hairline text-xs text-muted flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{t("sources.licence")}: {src.licence}</span>
                {src.url && <span className="font-mono truncate max-w-full">{src.url.replace(/^https?:\/\//, "").split("/")[0]}</span>}
              </div>
              <div className="mt-2 flex flex-wrap gap-1">{src.feeds.map((f) => <Chip key={f}>{f}</Chip>)}</div>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-muted mt-4">{t("sources.footer")}</p>
    </>
  );
}
