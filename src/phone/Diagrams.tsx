// S15 "How it works": simple step diagrams beside the phone. Each step is a button
// that shows the matching screen on the phone and outlines the control it names.
import type { TFn } from "../i18n";
import { Icon, type IconName } from "../components/icons";
import { Card, ChartSummary, cx } from "../components/ui";
import type { PhoneTab } from "./script";

export interface StepTarget { tab: PhoneTab; hl?: string; ask?: boolean }
interface Step { key: string; icon: IconName; to: StepTarget }

function Flow({ steps, pt, onStep, id }: { steps: Step[]; pt: TFn; onStep: (t: StepTarget) => void; id: string }) {
  const cols = steps.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-5";
  return (
    <ol className={cx("grid grid-cols-1 gap-2 sm:gap-3", cols)} data-testid={`flow-${id}`}>
      {steps.map((s, i) => (
        <li key={s.key} className="relative min-w-0">
          <button onClick={() => onStep(s.to)}
            className="w-full h-full flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 rounded-sm2 border hairline bg-card p-3 text-left hover:bg-track/50">
            <span className="flex items-center gap-2 shrink-0">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-track text-xs font-semibold tabular">{i + 1}</span>
              <Icon name={s.icon} size={20} className="text-green" />
            </span>
            <span className="text-[15px] leading-snug font-medium">{pt(s.key)}</span>
          </button>
          {i < steps.length - 1 && (
            <>
              <Icon name="chevronDown" size={16} className="sm:hidden mx-auto -mb-1 mt-0.5 text-muted" />
              <Icon name="chevronRight" size={16} className="hidden sm:block absolute top-1/2 -translate-y-1/2 -right-[14px] text-muted z-10" />
            </>
          )}
        </li>
      ))}
    </ol>
  );
}

export function Diagrams({ pt, onStep }: { pt: TFn; onStep: (t: StepTarget) => void }) {
  const map: { tab: PhoneTab; icon: IconName }[] = [
    { tab: "home", icon: "home" }, { tab: "tasks", icon: "check" }, { tab: "talk", icon: "mic" }, { tab: "help", icon: "call" },
  ];
  const rules = [1, 2, 3, 4, 5, 6];
  return (
    <div className="space-y-4 min-w-0">
      <div>
        <h2 className="text-lg font-semibold">{pt("phone.how")}</h2>
        <p className="text-sm text-muted">{pt("phone.howSub")}</p>
      </div>

      <Card title={pt("phone.d.map")}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-sm2 bg-track/60 p-2" data-testid="flow-map">
          {map.map((m) => (
            <button key={m.tab} onClick={() => onStep({ tab: m.tab, hl: `tab-${m.tab}` })}
              className="flex flex-col items-center gap-1.5 rounded-sm2 bg-card border hairline p-3 text-center hover:bg-track/50">
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-green-soft text-green"><Icon name={m.icon} size={20} /></span>
              <span className="font-semibold">{pt(`phone.tab.${m.tab}`)}</span>
              <span className="text-sm text-muted leading-snug">{pt(`phone.d.map.${m.tab}`)}</span>
            </button>
          ))}
        </div>
        <ChartSummary>{pt("phone.d.map.sum")}</ChartSummary>
      </Card>

      <Card title={pt("phone.d.voice")}>
        <Flow id="voice" pt={pt} onStep={onStep} steps={[
          { key: "phone.d.voice.1", icon: "mic", to: { tab: "home", hl: "mic" } },
          { key: "phone.d.voice.2", icon: "people", to: { tab: "talk", hl: "mic-talk" } },
          { key: "phone.d.voice.3", icon: "speaker", to: { tab: "talk", hl: "answer", ask: true } },
          { key: "phone.d.voice.4", icon: "hand", to: { tab: "talk", hl: "answer-action", ask: true } },
          { key: "phone.d.voice.5", icon: "check", to: { tab: "tasks", hl: "tasks" } },
        ]} />
        <ChartSummary>{pt("phone.d.voice.sum")}</ChartSummary>
      </Card>

      <Card title={pt("phone.d.task")}>
        <Flow id="task" pt={pt} onStep={onStep} steps={[
          { key: "phone.d.task.1", icon: "check", to: { tab: "tasks", hl: "tab-tasks" } },
          { key: "phone.d.task.2", icon: "camera", to: { tab: "tasks", hl: "task-main" } },
          { key: "phone.d.task.3", icon: "hand", to: { tab: "tasks", hl: "task-main" } },
          { key: "phone.d.task.4", icon: "people", to: { tab: "help", hl: "facilitator" } },
          { key: "phone.d.task.5", icon: "planner", to: { tab: "home", hl: "grade" } },
        ]} />
        <ChartSummary>{pt("phone.d.task.sum")}</ChartSummary>
      </Card>

      <Card title={pt("phone.d.meet")}>
        <Flow id="meet" pt={pt} onStep={onStep} steps={[
          { key: "phone.d.meet.1", icon: "send", to: { tab: "help", hl: "notice" } },
          { key: "phone.d.meet.2", icon: "people", to: { tab: "help", hl: "meeting" } },
          { key: "phone.d.meet.3", icon: "check", to: { tab: "help", hl: "meeting" } },
          { key: "phone.d.meet.4", icon: "doc", to: { tab: "help", hl: "meeting" } },
        ]} />
        <ChartSummary>{pt("phone.d.meet.sum")}</ChartSummary>
      </Card>

      <Card title={pt("phone.d.rules")}>
        <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-2">
          {rules.map((n) => (
            <li key={n} className="flex items-start gap-2.5 text-[15px] leading-snug">
              <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-green-soft text-green"><Icon name="check" size={13} strokeWidth={2.2} /></span>
              {pt(`phone.d.rule.${n}`)}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
