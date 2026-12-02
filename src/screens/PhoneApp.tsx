// S15. Phone app for the village head (GP President, VCDC Chair): a phone mockup with a
// scripted voice assistant, in English or Assamese, beside simple "how it works" diagrams.
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../state/app";
import { useUnit } from "../state/useUnit";
import { makeT } from "../i18n";
import labelsJson from "../i18n/labels.json";
import { Honest, PageHeader, Segmented } from "../components/ui";
import { MiniApp } from "../phone/MiniApp";
import { Diagrams, type StepTarget } from "../phone/Diagrams";
import type { MicSignal } from "../phone/VoiceChat";
import { voiceContext, type Labels, type PhoneLang, type PhoneTab } from "../phone/script";

const HL_MS = 2200;

export default function PhoneApp() {
  const { s, t } = useApp();
  const u = useUnit();
  const [lang, setLang] = useState<PhoneLang>(s.lang === "as" ? "as" : "en");
  useEffect(() => { setLang(s.lang === "as" ? "as" : "en"); }, [s.lang]);
  const [tab, setTab] = useState<PhoneTab>("home");
  const [hl, setHl] = useState<string | null>(null);
  const [signal, setSignal] = useState<MicSignal>({ n: 0, mode: "next" });
  const phoneRef = useRef<HTMLDivElement>(null);
  const hlTimer = useRef<number | undefined>(undefined);

  const pt = useMemo(() => makeT(lang, s.regime), [lang, s.regime]);
  const labels: Labels = { sabha: labelsJson[s.regime][lang].sabha, regime: s.regime };
  const ctx = useMemo(() => voiceContext(u.id, u.done), [u.id, u.done]);

  const flash = (target: string) => {
    window.clearTimeout(hlTimer.current); setHl(target);
    hlTimer.current = window.setTimeout(() => setHl(null), HL_MS);
  };
  useEffect(() => () => window.clearTimeout(hlTimer.current), []);
  // Bring the outlined control into view inside the phone (and the phone into view on small screens).
  useEffect(() => {
    if (!hl) return;
    const id = window.setTimeout(() => phoneRef.current?.querySelector(`[data-ph="${hl}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
    return () => window.clearTimeout(id);
  }, [hl, tab]);

  const mic = (mode: MicSignal["mode"]) => setSignal((x) => ({ n: x.n + 1, mode }));
  const onStep = (to: StepTarget) => {
    setTab(to.tab);
    if (to.ask) mic("ensure");
    if (to.hl) flash(to.hl);
  };

  return (
    <>
      <PageHeader title={t("phone.title")} sub={t("phone.sub")}
        right={<>
          <Honest kind="simulated">{t("phone.simulated")}</Honest>
          <Segmented<PhoneLang> label={t("phone.lang")} size="sm" value={lang} onChange={setLang}
            options={[{ value: "as", label: <span lang="as">অসমীয়া</span> }, { value: "en", label: "English" }]} />
        </>} />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="lg:sticky lg:top-[76px] shrink-0" ref={phoneRef}>
          <div className="mx-auto w-full max-w-[420px] lg:w-[360px]">
            <div className="relative flex flex-col overflow-hidden bg-bg border hairline rounded-[20px] h-[660px] lg:h-[min(740px,max(600px,calc(100vh-190px)))] lg:rounded-[44px] lg:border-[10px] lg:border-[#262b24] lg:shadow-xl"
              data-testid="phone-frame">
              <div className="hidden lg:flex relative items-center justify-between px-6 h-8 shrink-0 bg-card text-xs font-semibold tabular" aria-hidden="true">
                <span>10:42</span>
                <span className="absolute left-1/2 -translate-x-1/2 top-1.5 w-20 h-5 rounded-full bg-[#262b24]" />
                <span className="flex items-center gap-1.5 text-muted"><span>4G</span><span className="w-5 h-2.5 rounded-[3px] border border-current" /></span>
              </div>
              <MiniApp unit={u} lang={lang} onLang={() => setLang((l) => (l === "as" ? "en" : "as"))} pt={pt} labels={labels} ctx={ctx}
                tab={tab} onTab={setTab} hl={hl} flash={flash} signal={signal} onMic={mic} />
            </div>
          </div>
        </div>
        <div className="flex-1 min-w-0" lang={lang === "as" ? "as" : undefined}>
          <Diagrams pt={pt} onStep={onStep} />
        </div>
      </div>
    </>
  );
}
