// PAI-specific components: score ring, theme bar, action card, evidence capture, unit header.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { Action, GradeCode } from "../types";
import { CAT, actionById, gps, themes, unitsIn } from "../data";
import { actionGain, gradeLabel } from "../engine/pai";
import { useApp } from "../state/app";
import type { Unit } from "../state/useUnit";
import { sha256 } from "../lib/sha256";
import { TODAY, fmtDate, fmtInr, TODAY_ISO } from "../lib/format";
import { Icon, type IconName } from "./icons";
import { Bar, Button, Chip, Delta, GradeChip, Honest, Modal, cx, GRADE_FILL } from "./ui";

export function ScoreRing({ value, grade, projected, size = 168 }: { value: number; grade: GradeCode; projected?: number; size?: number }) {
  const { t } = useApp();
  const r = size / 2 - 10; const c = 2 * Math.PI * r;
  // 300-degree arc, open at the bottom.
  const arc = c * (300 / 360);
  const off = (v: number) => arc - (arc * Math.max(0, Math.min(100, v))) / 100;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${t("common.score")} ${Math.round(value)} of 100, grade ${grade}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(120deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={10} strokeLinecap="round" style={{ stroke: "var(--track)" }} strokeDasharray={`${arc} ${c}`} />
        {projected !== undefined && projected > value && (
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={10} strokeLinecap="round" style={{ stroke: GRADE_FILL[grade], opacity: 0.28, transition: "stroke-dashoffset .6s" }}
            strokeDasharray={`${arc} ${c}`} strokeDashoffset={off(projected)} />
        )}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={10} strokeLinecap="round" style={{ stroke: GRADE_FILL[grade], transition: "stroke-dashoffset .6s, stroke .3s" }}
          strokeDasharray={`${arc} ${c}`} strokeDashoffset={off(value)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-[40px] leading-none font-bold tabular tracking-tight">{Math.round(value)}</div>
        <div className="text-xs text-muted mt-1 mb-1.5">/ 100</div>
        <GradeChip grade={grade} size="sm" label={false} />
      </div>
    </div>
  );
}

export function ThemeBar({ themeId, value, delta, projected, to }: { themeId: number; value: number; delta?: number; projected?: number; to?: string }) {
  const { s } = useApp();
  const th = themes[themeId - 1];
  const tone = value >= 60 ? "green" : value >= 40 ? "amber" : "red";
  const body = (
    <div className="py-2">
      <div className="flex items-baseline justify-between gap-3 mb-1.5">
        <span className="text-sm leading-5 min-w-0">{s.lang === "as" ? <span lang="as">{th.as}</span> : th.en}</span>
        <span className="flex items-baseline gap-2 shrink-0">
          {delta !== undefined && Math.abs(delta) >= 0.05 && <span className="text-xs"><Delta v={delta} /></span>}
          <span className="tabular font-semibold w-7 text-right">{Math.round(value)}</span>
        </span>
      </div>
      <Bar value={value} tone={tone} ghost={projected} />
    </div>
  );
  return to ? <Link to={to} className="block rounded-sm2 -mx-2 px-2 hover:bg-track/50">{body}</Link> : body;
}

const EVIDENCE_ICON: Record<Action["evidence"], IconName> = { photo: "camera", document: "doc", resolution: "hand", data_entry: "keyboard" };

/** Action titles from the library, with regime words swapped in BTR mode. */
export function useActionTitle() {
  const { s } = useApp();
  return (a: Action) => {
    if (s.lang === "as") return s.regime === "BTR" ? a.title_as.replace("গাঁও সভা", "গাঁও পৰিষদৰ সভা") : a.title_as;
    return s.regime === "BTR" ? a.title_en.replace(/Gaon Sabha/g, "Village Council meeting").replace(/\bGP\b/g, "VCDC") : a.title_en;
  };
}

export function ActionCard({ action, gain, done, onDone, compact }: { action: Action; gain: number; done?: boolean; onDone?: () => void; compact?: boolean }) {
  const { t, s } = useApp(); const title = useActionTitle();
  const th = themes[action.theme_id - 1];
  return (
    <div className={cx("rounded-sm2 border hairline p-3.5 bg-card", done && "opacity-70")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted mb-0.5">{s.lang === "as" ? <span lang="as">{th.as}</span> : th.short}</div>
          <div className={cx("font-semibold leading-snug", done && "line-through decoration-muted")} lang={s.lang === "as" ? "as" : undefined}>{title(action)}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-lg font-bold tabular text-green leading-6">+{gain.toFixed(1)}</div>
          <div className="text-[11px] text-muted">{t("common.points")}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 text-sm text-muted">
        <span className="inline-flex items-center gap-1"><Icon name="clock" size={14} />{action.effort_days} {action.effort_days === 1 ? t("common.day") : t("common.days")}</span>
        <span className="inline-flex items-center gap-1"><Icon name="people" size={14} />{t(`owner.${action.owner_role}`)}</span>
        <span className="inline-flex items-center gap-1"><Icon name={EVIDENCE_ICON[action.evidence]} size={14} />{t(`evidence.${action.evidence}`)}</span>
        {!compact && <span>{action.cost_inr ? fmtInr(action.cost_inr) : t("common.free")}</span>}
      </div>
      {onDone && (
        <div className="mt-3">
          {done ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-green"><Icon name="check" size={16} />{t("common.done")}</span>
          ) : (
            <Button size="sm" onClick={onDone}><Icon name={EVIDENCE_ICON[action.evidence]} size={16} />{action.evidence === "photo" ? t("common.markDonePhoto") : t("common.markDone")}</Button>
          )}
        </div>
      )}
    </div>
  );
}

/** Simulated geo-tagged evidence capture: photo placeholder, GPS, time and a SHA-256 stamp. */
export function EvidenceModal({ unit, actionId, onClose }: { unit: Unit; actionId: string | null; onClose: () => void }) {
  const { d, t } = useApp(); const title = useActionTitle();
  const action = actionId ? actionById.get(actionId) ?? null : null;
  const [hash, setHash] = useState<string>("");
  const stamp = useMemo(() => {
    const base = unit.detail ? [unit.detail.officeLat, unit.detail.officeLng] : [26.35, 92.68];
    const lat = +(base[0] + 0.004).toFixed(5); const lng = +(base[1] - 0.003).toFixed(5);
    const at = new Date(TODAY); at.setHours(10, 42, 0, 0);
    return { lat, lng, at: `${fmtDate(TODAY_ISO)}, 10:42` , iso: at.toISOString() };
  }, [unit.detail]);
  useEffect(() => {
    if (!action) return;
    sha256(`${unit.id}|${action.id}|${stamp.lat},${stamp.lng}|${stamp.iso}`).then(setHash);
  }, [action, unit.id, stamp]);
  if (!action) return null;
  const confirm = () => {
    d({ type: "done", gp: unit.id, ids: [action.id], evidence: { [`${unit.id}:${action.id}`]: { at: stamp.iso, lat: stamp.lat, lng: stamp.lng, hash } } });
    onClose();
  };
  return (
    <Modal open onClose={onClose} title={title(action)}>
      <div className="rounded-sm2 overflow-hidden border hairline">
        <svg viewBox="0 0 320 180" className="w-full block" role="img" aria-label="Simulated evidence photo">
          <rect width="320" height="180" style={{ fill: "var(--green-soft)" }} />
          <rect y="118" width="320" height="62" style={{ fill: "var(--brown-soft)" }} />
          <path d="M0 120 C60 96 110 104 160 112 S260 100 320 108 V122 H0z" style={{ fill: "var(--green)", opacity: 0.35 }} />
          <rect x="128" y="70" width="64" height="52" rx="3" style={{ fill: "var(--card)", stroke: "var(--brown)" }} />
          <path d="M120 72 L160 46 L200 72z" style={{ fill: "var(--brown)", opacity: 0.8 }} />
          <rect x="152" y="96" width="16" height="26" style={{ fill: "var(--brown)", opacity: 0.55 }} />
          <circle cx="262" cy="38" r="14" style={{ fill: "var(--amber)", opacity: 0.5 }} />
        </svg>
        <div className="bg-ink text-card px-3 py-2 text-[11px] leading-4 font-mono tabular">
          <div>GEO-TAGGED EVIDENCE STAMP · SIMULATED</div>
          <div>GPS {stamp.lat.toFixed(5)} N, {stamp.lng.toFixed(5)} E</div>
          <div>{stamp.at} IST</div>
          <div className="break-all opacity-80">SHA-256 {hash ? `${hash.slice(0, 32)}…` : "computing"}</div>
        </div>
      </div>
      <p className="text-sm text-muted mt-3">
        {action.evidence === "photo" ? "In production, the facilitator's phone captures the photo with GPS and time, and the record cannot be edited later."
          : action.evidence === "resolution" ? "Links the resolution recorded at the in-person meeting as evidence."
          : action.evidence === "document" ? "Attaches the document with a time stamp and hash."
          : "Confirms the values were entered on the source system."}
      </p>
      <div className="flex items-center justify-between gap-2 mt-4">
        <Honest kind="simulated">capture</Honest>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>{t("common.cancel")}</Button>
          <Button variant="primary" onClick={confirm} disabled={!hash}><Icon name="check" size={16} />{t("common.markDone")}</Button>
        </div>
      </div>
    </Modal>
  );
}

/** "Pilot GP 07 (fictional) · Nagaon · Pilot Block 1" with a switcher among pilot units. */
export function UnitHeader({ unit, title }: { unit: Unit; title: string }) {
  const { s, d, t } = useApp();
  const options = useMemo(() => unitsIn(s.regime).filter((g) => g.districtId === unit.district.id && g.id.match(/-(GP|VC)-\d\d$/)), [s.regime, unit.district.id]);
  const inList = options.some((o) => o.id === unit.id);
  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted mb-1">
        <span>{unit.district.name}</span><span aria-hidden>·</span><span>{unit.block.name}</span>
        <Chip>{t("common.fictional")}</Chip>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight min-w-0">
          {title}
          {s.lang === "brx" && <span className="ml-2 align-middle text-sm font-normal text-muted">{t("top.bodoPending")}</span>}
        </h1>
        <label className="relative inline-flex items-center">
          <span className="sr-only">{t("common.selectGp")}</span>
          <select value={unit.id} onChange={(e) => d({ type: "gp", id: e.target.value })}
            className="appearance-none rounded-sm2 border hairline bg-card min-h-10 pl-3 pr-8 text-sm font-medium max-w-[70vw]">
            {!inList && <option value={unit.id}>{unit.lite.name}</option>}
            {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <Icon name="chevronDown" size={16} className="pointer-events-none absolute right-2.5 text-muted" />
        </label>
      </div>
    </div>
  );
}

/** Marginal composite gain of an action given current indicator scores. */
export const gainOf = (ind: number[], id: string) => actionGain(CAT, ind, id);
export const gradeName = (g: GradeCode) => gradeLabel(g);
export const allUnits = gps;
