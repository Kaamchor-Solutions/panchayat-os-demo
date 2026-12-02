// S15 phone app for the village head: four tabs (Home, Tasks, Talk, Help).
// Big targets, an icon and a word on every button, one main action per screen.
// Only Done and Undo touch global state, so the score matches GP Home and the Planner.
import { useMemo, useState, type ReactNode } from "react";
import { CAT, actionById, themes } from "../data";
import { gradeOf, gradeRank, pathToNextGrade } from "../engine/pai";
import { daysUntil } from "../lib/format";
import { useApp } from "../state/app";
import type { Unit } from "../state/useUnit";
import type { TFn } from "../i18n";
import { Icon, type IconName } from "../components/icons";
import { Bar, GRADE_FILL, cx } from "../components/ui";
import { VoiceChat, type MicSignal } from "./VoiceChat";
import { longDate, num, type Labels, type PhoneLang, type PhoneTab, type VoiceCtx } from "./script";

const TABS: { id: PhoneTab; icon: IconName }[] = [
  { id: "home", icon: "home" }, { id: "tasks", icon: "check" }, { id: "talk", icon: "mic" }, { id: "help", icon: "call" },
];
const THEME_ICON: Record<number, IconName> = { 1: "money", 2: "shield", 3: "people", 4: "water", 5: "leaf", 6: "assets", 7: "hand", 8: "sabha", 9: "people" };

export interface MiniAppProps {
  unit: Unit; lang: PhoneLang; onLang: () => void; pt: TFn; labels: Labels; ctx: VoiceCtx;
  tab: PhoneTab; onTab: (t: PhoneTab) => void; hl: string | null; flash: (target: string) => void;
  signal: MicSignal; onMic: (mode: MicSignal["mode"]) => void;
}

export function MiniApp(p: MiniAppProps) {
  const { unit: u, lang, pt, tab, hl } = p;
  const H = (k: string) => (hl === k ? "ph-hl" : "");
  const go = (t: PhoneTab, target?: string) => { p.onTab(t); if (target) p.flash(target); };

  return (
    <div className="flex flex-col flex-1 min-h-0" lang={lang === "as" ? "as" : "en"}>
      <header className="flex items-center gap-3 px-4 h-14 border-b hairline bg-card shrink-0">
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-green-soft text-green"><Icon name="village" size={20} /></span>
        <div className="min-w-0 flex-1">
          <div className="font-semibold truncate leading-5">{u.lite.name.replace(/\s*\(fictional\)$/, "")}</div>
          <div className="text-xs text-muted truncate">{u.district.name}</div>
        </div>
        <button onClick={p.onLang} aria-label={pt("phone.switchLang")} data-testid="phone-lang" data-ph="lang"
          className={cx("inline-flex items-center gap-1 rounded-full border hairline px-3 min-h-10 text-[15px] font-semibold", H("lang"))}>
          <span lang="as" className={lang === "as" ? "text-green" : "text-muted"}>অ</span>
          <span className="text-muted">/</span>
          <span className={lang === "en" ? "text-green" : "text-muted"}>A</span>
        </button>
      </header>

      <div className="flex-1 min-h-0 relative">
        <Pane on={tab === "home"}><HomeTab {...p} H={H} go={go} /></Pane>
        <Pane on={tab === "tasks"}><TasksTab {...p} H={H} /></Pane>
        <Pane on={tab === "talk"} scroll={false}>
          <VoiceChat lang={lang} pt={pt} labels={p.labels} ctx={p.ctx} signal={p.signal} hl={hl} onAction={(t, target) => go(t, target)} />
        </Pane>
        <Pane on={tab === "help"}><HelpTab {...p} H={H} /></Pane>
      </div>

      <nav aria-label={pt("phone.tab.home")} className="grid grid-cols-4 border-t hairline bg-card shrink-0" data-testid="phone-tabs">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => p.onTab(t.id)} aria-current={tab === t.id ? "page" : undefined} data-ph={`tab-${t.id}`}
            className={cx("flex flex-col items-center justify-center gap-1 min-h-[64px] text-[14px]", tab === t.id ? "text-green font-semibold" : "text-muted", H(`tab-${t.id}`))}>
            <span className={cx("inline-flex items-center justify-center rounded-full w-14 h-8", tab === t.id && "bg-green-soft")}><Icon name={t.icon} size={22} /></span>
            {pt(`phone.tab.${t.id}`)}
          </button>
        ))}
      </nav>
    </div>
  );
}

/** Tabs stay mounted so the conversation and timers survive a tab switch. */
function Pane({ on, children, scroll = true }: { on: boolean; children: ReactNode; scroll?: boolean }) {
  return <div className={cx("absolute inset-0", scroll && "overflow-y-auto", !on && "hidden")}>{children}</div>;
}

type TabProps = MiniAppProps & { H: (k: string) => string };

function HomeTab({ unit: u, lang, pt, ctx, H, go, onMic }: TabProps & { go: (t: PhoneTab, target?: string) => void }) {
  const improved = u.done.length > 0 && gradeRank(u.grade) > gradeRank(gradeOf(u.seedComposite));
  return (
    <div className="p-4 space-y-4">
      <p className="text-[20px] font-semibold">{pt("phone.greet")}</p>

      <div className={cx("card p-4 flex items-center gap-4", H("grade"))} data-ph="grade" data-testid="phone-grade">
        <div className="size-[72px] shrink-0 rounded-[18px] border-[3px] grid place-items-center text-[36px] font-bold" style={{ borderColor: GRADE_FILL[u.grade] }}>{u.grade}</div>
        <div className="min-w-0 flex-1">
          <div className="text-sm text-muted">{pt("phone.gradeNow")}</div>
          <div className="text-[17px] font-semibold leading-snug mt-0.5">
            {improved ? pt("phone.reached", { g: u.grade }) : ctx.next ? pt("phone.toNext", { n: num(lang, ctx.left.length), g: ctx.next }) : pt("phone.keepGoing")}
          </div>
          <div className="mt-2"><Bar value={u.composite} ghost={ctx.next ? ctx.projected : undefined} height={10} /></div>
        </div>
      </div>

      <button onClick={() => { go("talk"); onMic("next"); }} data-ph="mic" data-testid="phone-mic"
        className={cx("w-full card flex flex-col items-center gap-2 py-5", H("mic"))}>
        <span className="inline-flex size-20 items-center justify-center rounded-full bg-green text-card"><Icon name="mic" size={36} /></span>
        <span className="text-[20px] font-semibold">{pt("phone.speak")}</span>
        <span className="text-[15px] text-muted">{pt("phone.tapSpeak")}</span>
      </button>

      <div className="grid grid-cols-3 gap-2.5">
        <Tile icon="check" label={pt("phone.tile.tasks")} onClick={() => go("tasks", "task-main")} />
        <Tile icon="sabha" label={pt("phone.tile.meeting")} onClick={() => go("help", "meeting")} />
        <Tile icon="call" label={pt("phone.tile.help")} onClick={() => go("help", "call")} />
      </div>
      <p className="flex items-start gap-2 text-sm text-muted"><Icon name="wifi" size={16} className="mt-0.5 shrink-0" />{pt("phone.offline")}</p>
    </div>
  );
}

function Tile({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="card flex flex-col items-center justify-center gap-2 min-h-[96px] px-1 text-[15px] font-medium text-center leading-tight hover:bg-track/50">
      <span className="inline-flex size-10 items-center justify-center rounded-full bg-green-soft text-green"><Icon name={icon} size={22} /></span>
      {label}
    </button>
  );
}

function TasksTab({ unit: u, lang, pt, H }: TabProps) {
  const { d } = useApp();
  const [photos, setPhotos] = useState<Set<string>>(new Set());
  const [snapping, setSnapping] = useState<string | null>(null);
  const next = useMemo(() => pathToNextGrade(CAT, u.ind, u.done).actions.slice(0, 3), [u.ind, u.done]);
  const title = (id: string) => (lang === "as" ? actionById.get(id)!.title_as : actionById.get(id)!.title_en);
  const snap = (id: string) => { setSnapping(id); window.setTimeout(() => { setPhotos((s) => new Set(s).add(id)); setSnapping(null); }, 450); };

  return (
    <div className="p-4 space-y-3">
      <div>
        <h3 className="text-[20px] font-semibold">{pt("phone.tasksTitle")}</h3>
        <p className="text-[15px] text-muted">{pt("phone.tasksSub")}</p>
      </div>
      {!next.length && <p className="card p-4 text-[17px]">{pt("phone.noTasks")}</p>}
      {next.map((id, i) => {
        const a = actionById.get(id)!; const hasPhoto = photos.has(id); const first = i === 0;
        return (
          <div key={id} className={cx("card p-4", first && H("tasks"))} data-ph={first ? "tasks" : undefined} data-testid="phone-task">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-green-soft text-green"><Icon name={THEME_ICON[a.theme_id] ?? "check"} size={20} /></span>
              <div className="min-w-0">
                <div className="text-xs text-muted">{pt("phone.step", { n: num(lang, i + 1) })} · {lang === "as" ? themes[a.theme_id - 1].as : themes[a.theme_id - 1].short}</div>
                <div className="text-[17px] font-semibold leading-snug">{title(id)}</div>
                <div className="text-[15px] text-muted mt-0.5">{pt(a.effort_days === 1 ? "phone.aboutDay" : "phone.aboutDays", { n: num(lang, a.effort_days) })}</div>
              </div>
            </div>
            {hasPhoto && <div className="mt-3 flex items-center gap-2 rounded-sm2 bg-track px-3 py-2 text-[14px]"><Icon name="camera" size={16} />{pt("phone.photoSaved")}</div>}
            <button data-ph={first ? "task-main" : undefined} data-testid="phone-task-main"
              onClick={() => (hasPhoto ? d({ type: "done", gp: u.id, ids: [id] }) : snap(id))} disabled={snapping === id}
              className={cx("mt-3 w-full inline-flex items-center justify-center gap-2 rounded-sm2 min-h-14 text-[18px] font-semibold transition",
                hasPhoto ? "bg-green text-card" : "border-2 border-green text-green bg-card", snapping === id && "opacity-60", first && H("task-main"))}>
              <Icon name={hasPhoto ? "check" : "camera"} size={22} />{hasPhoto ? pt("phone.done") : pt("phone.takePhoto")}
            </button>
          </div>
        );
      })}
      {u.done.length > 0 && (
        <div className="pt-2">
          <h4 className="text-[15px] font-semibold text-muted mb-2">{pt("phone.finished")} ({num(lang, u.done.length)})</h4>
          <ul className="space-y-2">
            {u.done.map((id) => (
              <li key={id} className="flex items-center gap-3 rounded-sm2 bg-green-soft/60 px-3 py-2" data-testid="phone-finished">
                <Icon name="check" size={18} className="text-green shrink-0" />
                <span className="flex-1 min-w-0 text-[15px] leading-snug">{title(id)}</span>
                <button onClick={() => d({ type: "undone", gp: u.id, id })} className="text-[14px] text-blue min-h-10 px-2 shrink-0">{pt("phone.undo")}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function HelpTab({ lang, pt, ctx, H }: TabProps) {
  const [calling, setCalling] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <div className="p-4 space-y-4">
      <div className={cx("card p-4", H("facilitator"), H("call"))} data-ph="call">
        <div className="flex items-center gap-3" data-ph="facilitator">
          <span className="inline-flex size-12 items-center justify-center rounded-full bg-blue-soft text-blue"><Icon name="people" size={24} /></span>
          <div className="min-w-0">
            <div className="text-[18px] font-semibold">{pt("phone.facilitator")}</div>
            <div className="text-[15px] text-muted">{pt("phone.facilitatorSub")}</div>
          </div>
        </div>
        <button onClick={() => setCalling(true)} data-testid="phone-call"
          className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-sm2 bg-green text-card min-h-14 text-[18px] font-semibold">
          <Icon name="call" size={22} />{pt("phone.call")}
        </button>
        {calling && <p className="mt-2 text-[15px] text-muted" role="status">{pt("phone.calling")}</p>}
      </div>

      <div className={cx("card p-4", H("meeting"), H("notice"))} data-ph="meeting">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-12 items-center justify-center rounded-full bg-brown-soft text-brown"><Icon name="calendar" size={24} /></span>
          <div className="min-w-0">
            <div className="text-[15px] text-muted">{pt("phone.meeting")}</div>
            {ctx.sabhaDate ? (
              <div className="text-[18px] font-semibold">{longDate(lang, ctx.sabhaDate)} · <span className="font-normal">{pt("phone.inDays", { n: num(lang, daysUntil(ctx.sabhaDate)) })}</span></div>
            ) : <div className="text-[18px] font-semibold">{pt("phone.noDate")}</div>}
          </div>
        </div>
        {ctx.quorum !== null && <p className="mt-2 flex items-center gap-2 text-[15px]"><Icon name="people" size={18} className="text-muted" />{pt("phone.need", { n: num(lang, ctx.quorum) })}</p>}
        <button onClick={() => setSent(true)} disabled={sent} data-ph="notice" data-testid="phone-notice"
          className={cx("mt-3 w-full inline-flex items-center justify-center gap-2 rounded-sm2 min-h-14 text-[18px] font-semibold",
            sent ? "bg-green-soft text-green" : "border-2 border-green text-green bg-card")}>
          <Icon name={sent ? "check" : "send"} size={22} />{sent ? pt("phone.noticeSent") : pt("phone.sendNotice")}
        </button>
      </div>
    </div>
  );
}
