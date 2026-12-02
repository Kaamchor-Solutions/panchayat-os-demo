// S15 Talk tab: the scripted voice assistant. Listening, thinking and speaking are
// timed states with a CSS waveform; no microphone or speech engine is used.
import { useEffect, useRef, useState } from "react";
import type { TFn } from "../i18n";
import { Icon } from "../components/icons";
import { cx } from "../components/ui";
import { VOICE_ROOTS, voiceById, type Labels, type PhoneLang, type PhoneTab, type VoiceCtx, type VoiceNode } from "./script";

const LISTEN_MS = 1100, THINK_MS = 600, SPEAK_MS = 1800;
type Phase = "idle" | "listening" | "thinking" | "speaking";
interface Turn { key: number; id: string }
/** A request from outside the tab: the Home mic or a diagram step. */
export interface MicSignal { n: number; mode: "next" | "ensure" }

export function Wave({ bars = 5, className }: { bars?: number; className?: string }) {
  return (
    <span className={cx("ph-wave inline-flex items-center gap-[3px] h-5", className)} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => <span key={i} className="block w-[3px] h-full rounded-full bg-current" style={{ animationDelay: `${(i % 3) * 0.15}s` }} />)}
    </span>
  );
}

export function VoiceChat({ lang, pt, labels, ctx, signal, hl, onAction }: {
  lang: PhoneLang; pt: TFn; labels: Labels; ctx: VoiceCtx; signal: MicSignal; hl: string | null;
  onAction: (tab: PhoneTab, target: string) => void;
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pending, setPending] = useState<string | null>(null);
  const [speakingKey, setSpeakingKey] = useState<number | null>(null);
  const [typed, setTyped] = useState(0);
  const timers = useRef<number[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const busy = phase !== "idle";
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // Scroll the conversation only, never the page around the phone.
  useEffect(() => { const el = listRef.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" }); }, [turns.length, phase]);

  const q = (n: VoiceNode) => n.q(lang, labels);
  const ask = (id: string) => {
    if (busy) return;
    const node = voiceById.get(id)!; const len = q(node).length;
    setPending(id); setPhase("listening"); setTyped(0);
    // The spoken words appear as they are "heard".
    const steps = 12;
    for (let i = 1; i <= steps; i++) later(() => setTyped(Math.ceil((len * i) / steps)), (LISTEN_MS * i) / steps);
    later(() => setPhase("thinking"), LISTEN_MS);
    later(() => {
      const key = Date.now();
      setTurns((ts) => [...ts, { key, id }]); setPending(null); setPhase("speaking"); setSpeakingKey(key);
    }, LISTEN_MS + THINK_MS);
    later(() => { setPhase("idle"); setSpeakingKey(null); }, LISTEN_MS + THINK_MS + SPEAK_MS);
  };
  const replay = (key: number) => {
    if (busy) return;
    setPhase("speaking"); setSpeakingKey(key);
    later(() => { setPhase("idle"); setSpeakingKey(null); }, SPEAK_MS);
  };
  const nextRoot = () => (VOICE_ROOTS.find((r) => !turns.some((t) => t.id === r.id)) ?? VOICE_ROOTS[0]).id;

  // The Home mic and diagram steps start a question from outside.
  const lastSignal = useRef(signal.n);
  useEffect(() => {
    if (signal.n === lastSignal.current) return;
    lastSignal.current = signal.n;
    if (signal.mode === "ensure" && (turns.length || busy)) return;
    ask(nextRoot());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signal]);

  const last = turns.at(-1);
  const lastNode = last ? voiceById.get(last.id)! : null;
  const showFollow = !busy && lastNode;
  const statusText = phase === "listening" ? pt("phone.listening") : phase === "thinking" ? pt("phone.thinking") : phase === "speaking" ? pt("phone.speaking") : pt("phone.tapSpeak");

  return (
    <div className="flex flex-col h-full">
      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite">
        {!turns.length && !busy && (
          <div>
            <p className="text-[17px] text-muted mb-3">{pt("phone.pick")}</p>
            <div className={cx("grid grid-cols-2 gap-2.5 rounded-sm2", hl === "chips" && "ph-hl")} data-ph="chips">
              {VOICE_ROOTS.map((n) => (
                <button key={n.id} onClick={() => ask(n.id)} data-testid="phone-chip"
                  className="card flex flex-col items-start gap-2 p-3 min-h-[92px] text-left text-[16px] leading-snug font-medium hover:bg-track/50">
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-green-soft text-green"><Icon name={n.icon} size={20} /></span>
                  {q(n)}
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((t) => {
          const n = voiceById.get(t.id)!; const speaking = speakingKey === t.key; const isLast = t === last;
          return (
            <div key={t.key} className="space-y-2">
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-[16px] rounded-br-[4px] bg-green text-card px-3.5 py-2.5 text-[17px] leading-snug">
                  <span className="sr-only">{pt("phone.you")}: </span>{q(n)}
                </div>
              </div>
              <div className={cx("max-w-[92%] rounded-[16px] rounded-bl-[4px] bg-card border hairline px-3.5 py-3", isLast && hl === "answer" && "ph-hl")} data-ph={isLast ? "answer" : undefined} data-testid="phone-answer">
                <div className="flex items-center gap-2 text-sm text-muted mb-1">
                  <Icon name="speaker" size={16} />{pt("phone.assistant")}
                  {speaking && <Wave className="text-green" />}
                  {n.illustrative && <span className="ml-auto rounded-full bg-brown-soft text-brown px-2 text-xs leading-5">{pt("phone.illustrative")}</span>}
                </div>
                <p className="text-[17px] leading-relaxed">{n.a(lang, ctx, labels)}</p>
                {!speaking && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {n.action && (
                      <button onClick={() => onAction(n.action!.tab, n.action!.tab === "help" ? (n.action!.key === "phone.act.notice" ? "notice" : "call") : "task-main")}
                        data-ph={isLast ? "answer-action" : undefined} data-testid="phone-answer-action"
                        className={cx("inline-flex items-center gap-2 rounded-full bg-green text-card px-4 min-h-12 text-[16px] font-semibold", isLast && hl === "answer-action" && "ph-hl")}>
                        {pt(n.action.key)}<Icon name="chevronRight" size={18} />
                      </button>
                    )}
                    <button onClick={() => replay(t.key)} disabled={busy}
                      className="inline-flex items-center gap-2 rounded-full border hairline px-4 min-h-12 text-[16px] disabled:opacity-50">
                      <Icon name="speaker" size={18} />{pt("phone.hearAgain")}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {pending && (
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-[16px] rounded-br-[4px] bg-green-soft text-ink px-3.5 py-2.5 text-[17px] leading-snug">
              {q(voiceById.get(pending)!).slice(0, typed) || <Wave className="text-green" />}
            </div>
          </div>
        )}
        {phase === "thinking" && (
          <div className="ph-dots inline-flex gap-1.5 rounded-[16px] bg-card border hairline px-4 py-3" aria-label={pt("phone.thinking")}>
            {[0, 1, 2].map((i) => <span key={i} className="size-2 rounded-full bg-muted" style={{ animationDelay: `${i * 0.2}s` }} />)}
          </div>
        )}

        {showFollow && (
          <div>
            <p className="text-sm text-muted mb-2">{pt("phone.askAlso")}</p>
            <div className="flex flex-wrap gap-2">
              {[...lastNode!.follow, ...VOICE_ROOTS.map((r) => r.id).filter((id) => !lastNode!.follow.includes(id) && id !== lastNode!.id).slice(0, 2)].map((id, i) => {
                const n = voiceById.get(id)!;
                return (
                  <button key={id} onClick={() => ask(id)} data-testid={i < lastNode!.follow.length ? "phone-follow" : "phone-chip-more"}
                    className={cx("inline-flex items-center gap-2 rounded-full px-3.5 min-h-11 text-[15px] text-left",
                      i < lastNode!.follow.length ? "bg-green-soft text-green font-medium" : "border hairline text-ink")}>
                    <Icon name={n.icon} size={16} />{q(n)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="border-t hairline px-4 py-3 flex items-center gap-4 bg-card">
        <button onClick={() => ask(nextRoot())} disabled={busy} data-ph="mic-talk" aria-label={pt("phone.speak")} data-testid="phone-mic-talk"
          className={cx("inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-green text-card disabled:opacity-90", phase === "listening" && "ph-pulse", hl === "mic-talk" && "ph-hl")}>
          {phase === "listening" ? <Wave bars={4} /> : <Icon name="mic" size={30} />}
        </button>
        <div className="min-w-0 text-[18px] font-semibold" data-testid="phone-status">{statusText}</div>
      </div>
    </div>
  );
}
