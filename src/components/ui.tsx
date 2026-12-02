// Shared UI primitives for the design system.
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { GradeCode } from "../types";
import { useApp, useT } from "../state/app";
import { Icon } from "./icons";
import { STALE_DAYS } from "../config";
import { daysSince, fmtDateShort } from "../lib/format";

export function cx(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(" "); }

export function Card({ children, className, id, title, action, sub }: {
  children: ReactNode; className?: string; id?: string; title?: ReactNode; action?: ReactNode; sub?: ReactNode;
}) {
  return (
    <section id={id} className={cx("card p-4 sm:p-5 min-w-0", className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            {title && <h2 className="text-base font-semibold leading-6">{title}</h2>}
            {sub && <p className="text-sm text-muted mt-0.5">{sub}</p>}
          </div>
          {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, sub, right, eyebrow }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; eyebrow?: ReactNode }) {
  const { s, t } = useApp();
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div className="min-w-0">
        {eyebrow && <div className="text-sm text-muted mb-1">{eyebrow}</div>}
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
          {title}
          {s.lang === "brx" && <span className="ml-2 align-middle text-sm font-normal text-muted">{t("top.bodoPending")}</span>}
        </h1>
        {sub && <p className="text-muted mt-1 max-w-2xl">{sub}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

const GRADE_STYLE: Record<GradeCode, string> = {
  "A+": "bg-green text-card", A: "bg-green text-card", B: "bg-grade-b text-on-grade-b",
  C: "bg-amber-soft text-amber-ink ring-1 ring-inset ring-amber/30", D: "bg-red-soft text-red ring-1 ring-inset ring-red/25",
};
export const GRADE_FILL: Record<GradeCode, string> = { "A+": "var(--green)", A: "var(--green)", B: "var(--grade-b)", C: "var(--amber)", D: "var(--red)" };

export function GradeChip({ grade, size = "md", label = true }: { grade: GradeCode; size?: "sm" | "md" | "lg"; label?: boolean }) {
  const t = useT();
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full font-semibold whitespace-nowrap", GRADE_STYLE[grade],
      size === "sm" ? "px-2 py-0 text-xs leading-5" : size === "lg" ? "px-3 py-1 text-base" : "px-2.5 py-0.5 text-sm")}>
      {grade}{label && <span className="font-normal opacity-90">· {t(`grade.${grade}`)}</span>}
    </span>
  );
}

export function Delta({ v, digits = 1, suffix = "" }: { v: number; digits?: number; suffix?: string }) {
  if (Math.abs(v) < 0.05) return <span className="text-muted tabular">±0{suffix}</span>;
  return <span className={cx("tabular font-semibold", v > 0 ? "text-green" : "text-red")}>Δ {v > 0 ? "+" : "−"}{Math.abs(v).toFixed(digits)}{suffix}</span>;
}

export function Chip({ children, tone = "neutral", className, title }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "red" | "blue" | "brown"; className?: string; title?: string }) {
  const tones = {
    neutral: "bg-track text-muted", green: "bg-green-soft text-green", amber: "bg-amber-soft text-amber-ink",
    red: "bg-red-soft text-red", blue: "bg-blue-soft text-blue", brown: "bg-brown-soft text-brown",
  };
  return <span title={title} className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", tones[tone], className)}>{children}</span>;
}

export function Dot({ tone }: { tone: "green" | "amber" | "red" | "blue" | "muted" }) {
  const c = { green: "bg-green", amber: "bg-amber", red: "bg-red", blue: "bg-blue", muted: "bg-muted" }[tone];
  return <span className={cx("inline-block size-2 rounded-full shrink-0", c)} aria-hidden="true" />;
}

/** "Simulated" / "Illustrative" honesty label. */
export function Honest({ kind, children }: { kind: "simulated" | "illustrative" | "synthetic"; children?: ReactNode }) {
  const t = useT();
  const label = kind === "simulated" ? t("common.simulated") : kind === "illustrative" ? t("common.illustrative") : "Synthetic";
  return <Chip tone="brown"><Icon name="flag" size={12} />{label}{children && <span className="font-normal">· {children}</span>}</Chip>;
}

/** Info icon with a tap/hover popover. Used for "Simplified prototype method" and jargon. */
export function InfoTip({ text, label = "More information", children }: { text: ReactNode; label?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId(); const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("click", off); return () => document.removeEventListener("click", off);
  }, [open]);
  return (
    <span ref={ref} className="relative inline-flex align-middle">
      <button type="button" aria-label={label} aria-expanded={open} aria-describedby={open ? id : undefined}
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}
        className="inline-flex items-center gap-1 text-muted hover:text-ink p-0.5 -m-0.5 rounded">
        {children}<Icon name="info" size={15} />
      </button>
      {open && (
        <span role="tooltip" id={id} className="absolute z-50 left-1/2 -translate-x-1/2 top-full mt-1.5 w-64 max-w-[calc(100vw-32px)] rounded-sm2 bg-ink text-card text-xs leading-5 font-normal p-2.5 shadow-lg text-left normal-case tracking-normal">
          {text}
        </span>
      )}
    </span>
  );
}

export function ScoringInfo() {
  const t = useT();
  return <InfoTip label="About this score" text={t("common.scoringNote")} />;
}

/** Jargon with a dotted underline and a definition on tap. */
export function Term({ children, def }: { children: ReactNode; def: string }) {
  return (
    <span className="inline-flex items-baseline gap-0.5">
      <span className="underline decoration-dotted decoration-muted underline-offset-2">{children}</span>
      <InfoTip text={def} label="Definition" />
    </span>
  );
}

export function SourceChip({ name, date, connected = true }: { name: string; date?: string | null; connected?: boolean }) {
  const t = useT();
  const stale = date ? daysSince(date) > STALE_DAYS : false;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border hairline px-2 py-0.5 text-xs text-muted whitespace-nowrap"
      title={date ? `${name}, ${t("common.updated")} ${fmtDateShort(date)}${stale ? `, ${t("common.stale")}` : ""}` : name}>
      {!connected ? <Dot tone="muted" /> : stale ? <Dot tone="amber" /> : <Dot tone="green" />}
      {name}{date ? ` · ${fmtDateShort(date)}` : !connected ? ` · ${t("common.notConnected")}` : ""}
    </span>
  );
}

export function StatTile({ value, label, sub, tone, children, className }: { value: ReactNode; label: ReactNode; sub?: ReactNode; tone?: "green" | "amber" | "red" | "blue"; children?: ReactNode; className?: string }) {
  const bar = tone ? { green: "bg-green", amber: "bg-amber", red: "bg-red", blue: "bg-blue" }[tone] : "";
  return (
    <div className={cx("card p-4 min-w-0 relative overflow-hidden", className)}>
      {tone && <span className={cx("absolute left-0 top-4 bottom-4 w-[3px] rounded-r", bar)} aria-hidden="true" />}
      <div className="text-2xl font-bold tabular tracking-tight">{value}</div>
      <div className="text-sm text-muted mt-0.5">{label}</div>
      {sub && <div className="text-xs text-muted mt-1">{sub}</div>}
      {children}
    </div>
  );
}

export function Bar({ value, max = 100, tone = "green", height = 8, ghost }: { value: number; max?: number; tone?: string; height?: number; ghost?: number }) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  const g = ghost !== undefined ? Math.max(0, Math.min(100, (ghost / max) * 100)) : null;
  return (
    <div className="relative w-full rounded-full bg-track overflow-hidden" style={{ height }}>
      {g !== null && g > w && <div className="absolute inset-y-0 left-0 rounded-full opacity-35" style={{ width: `${g}%`, background: `var(--${tone})` }} />}
      <div className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-500" style={{ width: `${w}%`, background: `var(--${tone})` }} />
    </div>
  );
}

export function Button({ children, onClick, variant = "secondary", size = "md", className, disabled, type = "button", ariaLabel, title }: {
  children: ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "ghost" | "quiet"; size?: "sm" | "md";
  className?: string; disabled?: boolean; type?: "button" | "submit"; ariaLabel?: string; title?: string;
}) {
  const v = {
    primary: "bg-green text-card hover:opacity-90 border border-transparent",
    secondary: "bg-card border hairline hover:bg-track",
    ghost: "border border-transparent hover:bg-track",
    quiet: "border border-transparent text-blue hover:underline px-1",
  }[variant];
  return (
    <button type={type} onClick={onClick} disabled={disabled} aria-label={ariaLabel} title={title}
      className={cx("inline-flex items-center justify-center gap-1.5 rounded-sm2 font-medium transition disabled:opacity-45 disabled:cursor-not-allowed",
        size === "sm" ? "min-h-9 px-3 text-sm" : "min-h-11 px-4", v, className)}>
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label, size = "md" }: {
  value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string; size?: "sm" | "md";
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-sm2 bg-track p-0.5 gap-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cx("rounded-[8px] font-medium transition whitespace-nowrap", size === "sm" ? "px-2.5 min-h-8 text-sm" : "px-3 min-h-9 text-sm",
            value === o.value ? "bg-card shadow-sm text-ink" : "text-muted hover:text-ink")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function CheckRow({ ok, label, detail, right }: { ok: boolean | null; label: ReactNode; detail?: ReactNode; right?: ReactNode }) {
  return (
    <li className="flex items-start gap-3 py-2.5 border-b hairline last:border-0">
      <span className={cx("mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full",
        ok === null ? "bg-track text-muted" : ok ? "bg-green-soft text-green" : "bg-red-soft text-red")}>
        <Icon name={ok ? "check" : ok === null ? "more" : "cross"} size={13} strokeWidth={2.2} />
        <span className="sr-only">{ok ? "Met" : ok === null ? "Not applicable" : "Not met"}</span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="leading-5">{label}</div>
        {detail && <div className="text-sm text-muted">{detail}</div>}
      </div>
      {right && <div className="shrink-0 text-sm text-muted text-right">{right}</div>}
    </li>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined}>
      <div className="absolute inset-0 bg-black/35" onClick={onClose} />
      <div className={cx("relative card w-full max-h-[90vh] overflow-auto p-5 rounded-b-none sm:rounded-b-[var(--radius)]", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <div className="flex items-start justify-between gap-3 mb-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="tap -m-2 inline-flex items-center justify-center text-muted hover:text-ink" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="text-sm text-muted py-6 text-center">{children}</div>;
}

/** Plain-text summary under every chart (accessibility rule). */
export function ChartSummary({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted mt-2">{children}</p>;
}

export function Why({ text }: { text: string }) {
  const t = useT();
  return <InfoTip label={t("common.whyMatters")} text={text}><span className="text-xs">{t("common.whyMatters")}</span></InfoTip>;
}
