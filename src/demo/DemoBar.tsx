// Demo mode: a small step counter that walks the 16 steps of the pitch.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../state/app";
import { DEMO_STEPS, type DemoStep } from "./steps";
import { Icon } from "../components/icons";
import { cx } from "../components/ui";

export function useApplyStep() {
  const { d } = useApp(); const nav = useNavigate();
  return (step: DemoStep) => {
    d({ type: "regime", regime: step.regime });
    d({ type: "role", role: step.role });
    if (step.gp) d({ type: "gp", id: step.gp });
    if (step.plannerSel && step.gp) d({ type: "plannerSel", gp: step.gp, ids: step.plannerSel });
    if (step.sabhaAutofill && step.gp) d({ type: "sabhaAutofill", gp: step.gp });
    if (step.ask) d({ type: "ask", open: true, q: step.ask });
    else d({ type: "ask", open: false, q: null });
    nav(step.route);
  };
}

export function DemoBar() {
  const { s, d, t } = useApp();
  const apply = useApplyStep();
  const [expanded, setExpanded] = useState(true);
  const [now, setNow] = useState(Date.now());
  const i = s.demoStep;
  useEffect(() => { if (i === null) return; const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, [i]);

  useEffect(() => { if (i !== null) apply(DEMO_STEPS[i]); }, [i, s.revision]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (i === null) return;
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight" && i < DEMO_STEPS.length - 1) d({ type: "demo", step: i + 1 });
      if (e.key === "ArrowLeft" && i > 0) d({ type: "demo", step: i - 1 });
      if (e.key === "Escape") d({ type: "demo", step: null });
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [i, d]);

  if (i === null) return null;
  const step = DEMO_STEPS[i];
  const secs = s.demoStarted ? Math.floor((now - s.demoStarted) / 1000) : 0;
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <div className="fixed z-[61] inset-x-2 bottom-[64px] lg:bottom-4 lg:left-1/2 lg:-translate-x-1/2 lg:w-[640px] no-print" role="region" aria-label={t("demo.label")} data-testid="demo-bar">
      <div className="rounded-[16px] bg-ink text-card shadow-2xl px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold tabular rounded-full bg-card/15 px-2 py-0.5" data-testid="demo-counter">{t("demo.step", { n: step.n, total: DEMO_STEPS.length })}</span>
          <span className="text-xs tabular opacity-70">{step.time} · {clock}</span>
          <span className="text-sm font-semibold truncate flex-1">{step.screen}</span>
          <button onClick={() => setExpanded((e) => !e)} className="size-9 inline-flex items-center justify-center rounded-full hover:bg-card/10" aria-label={expanded ? t("demo.collapse") : t("demo.expand")}>
            <Icon name="chevronDown" size={18} className={cx("transition-transform", !expanded && "rotate-180")} />
          </button>
          <button onClick={() => d({ type: "demo", step: null })} className="size-9 inline-flex items-center justify-center rounded-full hover:bg-card/10" aria-label={t("demo.exit")}><Icon name="close" size={18} /></button>
        </div>
        {expanded && (
          <div className="mt-2 text-sm">
            <p className="leading-6"><span className="opacity-60">{t("demo.say")} </span>“{step.say}”</p>
            <p className="text-xs opacity-60 mt-1">{t("demo.show")} {step.show}</p>
          </div>
        )}
        <div className="flex items-center gap-2 mt-3">
          <div className="flex-1 flex gap-0.5" aria-hidden="true">{DEMO_STEPS.map((x, k) => <span key={x.n} className={cx("h-1 flex-1 rounded-full", k <= i ? "bg-card" : "bg-card/20")} />)}</div>
          <button disabled={i === 0} onClick={() => d({ type: "demo", step: i - 1 })} className="min-h-10 px-3 rounded-[10px] text-sm font-medium bg-card/10 hover:bg-card/20 disabled:opacity-30">{t("common.back")}</button>
          {i < DEMO_STEPS.length - 1
            ? <button onClick={() => d({ type: "demo", step: i + 1 })} className="min-h-10 px-4 rounded-[10px] text-sm font-semibold bg-card text-ink hover:opacity-90" data-testid="demo-next">{t("common.next")}</button>
            : <button onClick={() => d({ type: "demo", step: null })} className="min-h-10 px-4 rounded-[10px] text-sm font-semibold bg-card text-ink">{t("demo.finish")}</button>}
        </div>
      </div>
    </div>
  );
}
