// S14. Public panchayat page (phase 2 stub): read-only score, last meeting and works.
import { useApp } from "../state/app";
import { useUnit } from "../state/useUnit";
import { unitHash } from "../engine/pai";
import { fmtDate, fmtInr } from "../lib/format";
import { Bar, Card, Chip, GradeChip, Honest, ScoringInfo } from "../components/ui";
import { ScoreRing } from "../components/pai";

/** Decorative grid standing in for a QR code (not scannable). */
function QrPlaceholder({ seed }: { seed: string }) {
  const n = 21; const cells: [number, number][] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
    if (!finder && unitHash(`${seed}:${x}:${y}`) < 0.45) cells.push([x, y]);
  }
  const Finder = ({ x, y }: { x: number; y: number }) => <><rect x={x} y={y} width={7} height={7} style={{ fill: "var(--ink)" }} /><rect x={x + 1} y={y + 1} width={5} height={5} style={{ fill: "var(--card)" }} /><rect x={x + 2} y={y + 2} width={3} height={3} style={{ fill: "var(--ink)" }} /></>;
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className="size-32" role="img" aria-label="QR code placeholder, not scannable">
      <rect x={-1} y={-1} width={n + 2} height={n + 2} style={{ fill: "var(--card)" }} />
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} style={{ fill: "var(--ink)" }} />)}
      <Finder x={0} y={0} /><Finder x={14} y={0} /><Finder x={0} y={14} />
    </svg>
  );
}

export default function Public() {
  const { t } = useApp();
  const u = useUnit();
  const last = u.detail?.sabhas.at(-1);
  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-2 mb-4"><Chip tone="blue">{t("public.phase2")}</Chip><Honest kind="illustrative" /></div>
      <Card>
        <div className="text-sm text-muted">{u.district.name} · {u.block.name}</div>
        <h1 className="text-2xl font-bold mt-1">{u.lite.name}</h1>
        <div className="flex flex-col sm:flex-row items-center gap-6 mt-5">
          <ScoreRing value={u.composite} grade={u.grade} size={150} />
          <div className="flex-1 w-full">
            <div className="flex items-center gap-2 text-sm text-muted">{t("home.composite")}<ScoringInfo /></div>
            <div className="mt-1"><GradeChip grade={u.grade} size="lg" /></div>
            {last && <p className="text-sm mt-4"><span className="text-muted">{t("public.lastSabha")}</span> {fmtDate(last.date)} · {last.quorumMet ? t("sabha.quorumMet") : t("sabha.quorumNotMet")}</p>}
          </div>
        </div>
        {u.detail && (
          <div className="mt-6">
            <h2 className="font-semibold mb-2">{t("assets.works")}</h2>
            <ul className="space-y-3">{u.detail.works.map((w) => (
              <li key={w.id}><div className="flex justify-between text-sm"><span>{w.name}</span><span className="text-muted">{w.stage}</span></div>
                <div className="mt-1"><Bar value={w.spent} max={w.budget} tone="blue" height={5} /></div>
                <div className="text-xs text-muted mt-0.5">{fmtInr(w.spent)} / {fmtInr(w.budget)}</div></li>
            ))}</ul>
          </div>
        )}
        <div className="mt-6 pt-5 border-t hairline flex items-center gap-4">
          <QrPlaceholder seed={u.id} />
          <p className="text-sm text-muted">{t("public.qr")}</p>
        </div>
      </Card>
    </div>
  );
}
