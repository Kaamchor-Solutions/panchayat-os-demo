// S12. Ask: a slide-over with scripted answers from src/data/assistant.json.
// Simulated assistant: no AI call is made. Matching is keyword overlap.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { assistant, sourceName } from "../data";
import { useApp } from "../state/app";
import type { QA } from "../types";
import { Icon } from "../components/icons";
import { Chip, SourceChip, cx } from "../components/ui";

const STOP = new Set(["the", "a", "an", "is", "our", "we", "do", "of", "to", "in", "for", "my", "what", "which", "how", "are", "can", "this", "be", "by", "and", "with", "on", "it", "i", "have", "does"]);
const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w && !STOP.has(w));

export function matchQuestion(input: string): QA | null {
  const w = new Set(words(input)); if (!w.size) return null;
  let best: QA | null = null; let bestScore = 0;
  for (const q of assistant) {
    for (const text of [q.q_en, q.q_as].filter(Boolean) as string[]) {
      const qw = new Set(words(text));
      const inter = [...w].filter((x) => qw.has(x) || [...qw].some((y) => y.length > 4 && x.length > 4 && (y.startsWith(x.slice(0, 5)) || x.startsWith(y.slice(0, 5))))).length;
      // Need at least two shared words (or all of a one-word query) to avoid chance matches.
      if (inter < Math.min(2, w.size)) continue;
      const score = inter / Math.sqrt(qw.size * w.size);
      if (score > bestScore) { bestScore = score; best = q; }
    }
  }
  return bestScore >= 0.34 ? best : null;
}

interface Turn { id: number; q: string; a: QA | null }

export function AskPanel() {
  const { s, d, t } = useApp(); const nav = useNavigate();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const qText = (q: QA) => (s.lang === "as" && q.q_as ? q.q_as : q.q_en ?? q.q_as ?? "");
  const suggested = useMemo(() => assistant.filter((q) => q.roles.includes(s.role)).slice(0, 6), [s.role]);

  const ask = (text: string, qa?: QA | null) => {
    if (!text.trim()) return;
    const a = qa === undefined ? matchQuestion(text) : qa;
    setInput(""); setTyping(true);
    window.setTimeout(() => { setTurns((ts) => [...ts, { id: Date.now(), q: text, a }]); setTyping(false); }, 550);
  };

  // A question pushed from elsewhere (demo mode step 15).
  useEffect(() => {
    if (s.askOpen && s.askQ) { const qa = assistant.find((x) => x.q_en === s.askQ || x.q_as === s.askQ) ?? null; ask(s.askQ, qa); d({ type: "ask", open: true, q: null }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.askOpen, s.askQ]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [turns, typing]);
  useEffect(() => {
    if (!s.askOpen) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") d({ type: "ask", open: false }); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [s.askOpen, d]);

  const go = (route: string) => {
    const [path, query = ""] = route.split("?");
    const p = new URLSearchParams(query);
    const lang = p.get("lang"); if (lang === "as" || lang === "en") { d({ type: "lang", lang }); p.delete("lang"); }
    if (path.startsWith("/district/kokrajhar") || path.startsWith("/sabha") && p.get("consent") === "1") d({ type: "regime", regime: "BTR" });
    nav(`${path}${p.toString() ? `?${p}` : ""}`);
    if (window.innerWidth < 1024) d({ type: "ask", open: false });
  };

  if (!s.askOpen) return null;
  return (
    <div className="fixed inset-0 z-[58] lg:inset-auto lg:top-[60px] lg:right-0 lg:bottom-0 lg:w-[420px] no-print" role="dialog" aria-modal="false" aria-label={t("ask.title")}>
      <div className="absolute inset-0 bg-black/30 lg:hidden" onClick={() => d({ type: "ask", open: false })} />
      <div className="absolute inset-x-0 bottom-0 top-10 lg:top-0 bg-bg border-l hairline rounded-t-[20px] lg:rounded-none flex flex-col shadow-xl">
        <header className="px-4 pt-4 pb-3 border-b hairline">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-lg flex items-center gap-2"><Icon name="ask" size={20} />{t("ask.title")}</h2>
            <button className="tap -mr-2 inline-flex items-center justify-center text-muted hover:text-ink" aria-label={t("common.close")} onClick={() => d({ type: "ask", open: false })}><Icon name="close" /></button>
          </div>
          <p className="text-xs text-muted mt-1 flex items-start gap-1.5" data-testid="simulated-label"><Chip tone="brown">{t("common.simulated")}</Chip><span>{t("ask.label")}</span></p>
        </header>

        <div className="flex-1 overflow-auto px-4 py-3 space-y-4 scrollbar-thin">
          {turns.length === 0 && <p className="text-sm text-muted">{t("ask.intro")}</p>}
          {turns.map((turn) => (
            <div key={turn.id} className="space-y-2">
              <div className="ml-auto max-w-[85%] w-fit rounded-[14px] rounded-br-[4px] bg-green text-card px-3 py-2 text-sm">{turn.q}</div>
              <div className="max-w-[92%] rounded-[14px] rounded-bl-[4px] bg-card border hairline px-3 py-2.5 text-sm" data-testid="answer">
                {turn.a ? (
                  <>
                    <p className="leading-6" lang={s.lang === "as" && turn.a.a_as ? "as" : undefined}>{s.lang === "as" && turn.a.a_as ? turn.a.a_as : turn.a.a_en ?? turn.a.a_as}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Chip tone="blue">{t("ask.from")} {turn.a.screen}</Chip>
                      {turn.a.sources.map((src) => <SourceChip key={src} name={sourceName(src)} />)}
                    </div>
                    <button onClick={() => go(turn.a!.route)} className="mt-2.5 inline-flex items-center gap-1.5 rounded-sm2 border hairline px-3 min-h-9 text-sm font-medium hover:bg-track" data-testid="answer-link">
                      {t("ask.open", { s: turn.a.screen })}<Icon name="chevronRight" size={15} />
                    </button>
                  </>
                ) : <p className="leading-6 text-muted">{t("ask.noMatch")}</p>}
              </div>
            </div>
          ))}
          {typing && <div className="w-16 rounded-[14px] bg-card border hairline px-3 py-2.5 flex gap-1" aria-label="Typing">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 rounded-full bg-muted animate-pulse" style={{ animationDelay: `${i * 150}ms` }} />)}</div>}
          <div ref={endRef} />
        </div>

        <div className="border-t hairline px-4 pt-3 pb-4 space-y-2.5">
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-auto scrollbar-thin">
            {(showAll ? assistant : suggested).map((q) => (
              <button key={q.id} data-testid="prompt" onClick={() => ask(qText(q), q)} className="rounded-full border hairline bg-card px-3 py-1.5 text-xs text-left hover:bg-track" lang={s.lang === "as" && q.q_as ? "as" : undefined}>{qText(q)}</button>
            ))}
          </div>
          <button className="text-xs text-blue hover:underline" onClick={() => setShowAll((v) => !v)}>{showAll ? t("ask.fewer") : t("ask.all", { n: assistant.length })}</button>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
            <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("ask.placeholder")} aria-label={t("ask.placeholder")}
              className="flex-1 min-w-0 rounded-sm2 border hairline bg-card min-h-11 px-3 text-sm" />
            <button type="submit" className={cx("rounded-sm2 bg-green text-card px-4 min-h-11 inline-flex items-center", !input.trim() && "opacity-50")} aria-label={t("ask.send")}><Icon name="send" size={18} /></button>
          </form>
        </div>
      </div>
    </div>
  );
}
