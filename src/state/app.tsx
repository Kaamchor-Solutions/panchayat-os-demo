// Global prototype state. Everything is in memory (resets on reload) except
// the language choice, which persists in localStorage inside try/catch.

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import type { Lang, Regime, RoleId } from "../types";
import { makeT, type TFn } from "../i18n";
import { ROLES, heroUnit, regimeForRole, roleDef, roleForRegime } from "./roles";

export type ThemePref = "system" | "light" | "dark";

export interface SabhaDraft {
  date: string; venue: string; agenda: string[];
  men: number; women: number; other: number;
  votes: Record<string, { for: number; against: number; abstain: number }>;
  minutes: string; paiValidated: boolean; consentRecorded: boolean; noticeSent: boolean;
  anchored: string | null;
}

export interface AppState {
  regime: Regime; role: RoleId; lang: Lang; theme: ThemePref; wireframe: boolean;
  gpId: string;
  done: Record<string, string[]>;           // gp id -> completed action ids
  evidence: Record<string, { at: string; lat: number; lng: number; hash: string }>; // `${gp}:${action}`
  plannerSel: Record<string, string[]>;     // gp id -> ticked (not yet done) actions
  sabha: Record<string, SabhaDraft>;
  askOpen: boolean; askQ: string | null;
  demoStep: number | null;
  demoStarted: number | null;               // ms timestamp, for the pacing clock
  sabhaAutofill: string | null;             // gp id whose Sabha Kit should fill in a demo meeting
  revision: number;                         // bumps on reset to remount screens
}

type Act =
  | { type: "regime"; regime: Regime }
  | { type: "role"; role: RoleId }
  | { type: "lang"; lang: Lang }
  | { type: "theme"; theme: ThemePref }
  | { type: "wireframe"; on: boolean }
  | { type: "gp"; id: string }
  | { type: "done"; gp: string; ids: string[]; evidence?: AppState["evidence"] }
  | { type: "undone"; gp: string; id: string }
  | { type: "plannerSel"; gp: string; ids: string[] }
  | { type: "sabha"; gp: string; draft: SabhaDraft }
  | { type: "ask"; open: boolean; q?: string | null }
  | { type: "demo"; step: number | null }
  | { type: "sabhaAutofill"; gp: string | null }
  | { type: "reset" };

function readLang(): Lang {
  try { const v = localStorage.getItem("pos.lang"); if (v === "en" || v === "as" || v === "brx") return v; } catch { /* storage blocked */ }
  return "en";
}

/** Deep links can preset the view: #/home?role=president&regime=BTR&lang=as&mode=dark&wire=1 */
function fromUrl(): Partial<AppState> {
  try {
    const q = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
    const out: Partial<AppState> = {};
    const role = q.get("role") as RoleId | null;
    if (role && ROLES.some((r) => r.id === role)) { out.role = role; const r = roleDef(role).regime; if (r !== "both") out.regime = r; }
    const regime = q.get("regime"); if (regime === "PRD" || regime === "BTR") { out.regime = regime; out.role = roleForRegime(out.role ?? "commissioner", regime); }
    const lang = q.get("lang"); if (lang === "en" || lang === "as" || lang === "brx") out.lang = lang;
    const theme = q.get("mode"); if (theme === "light" || theme === "dark") out.theme = theme;
    if (q.get("wire") === "1") out.wireframe = true;
    if (q.get("ask") === "1") out.askOpen = true;
    const demo = Number(q.get("demo")); if (demo >= 1 && demo <= 16) { out.demoStep = demo - 1; out.demoStarted = Date.now(); }
    return out;
  } catch { return {}; }
}

const initial = (): AppState => {
  const u = typeof window === "undefined" ? {} : fromUrl();
  const regime = u.regime ?? "PRD";
  return {
    regime, role: u.role ?? "commissioner", lang: u.lang ?? readLang(), theme: u.theme ?? "system", wireframe: u.wireframe ?? false,
    gpId: heroUnit(regime), done: {}, evidence: {}, plannerSel: {}, sabha: {},
    askOpen: u.askOpen ?? false, askQ: null, demoStep: u.demoStep ?? null, demoStarted: u.demoStarted ?? null, sabhaAutofill: null, revision: 0,
  };
};

function reducer(s: AppState, a: Act): AppState {
  switch (a.type) {
    case "regime": {
      if (a.regime === s.regime) return s;
      return { ...s, regime: a.regime, role: roleForRegime(s.role, a.regime), gpId: heroUnit(a.regime) };
    }
    case "role": {
      const regime = regimeForRole(a.role, s.regime);
      return { ...s, role: a.role, regime, gpId: regime !== s.regime ? heroUnit(regime) : s.gpId };
    }
    case "lang": return { ...s, lang: a.lang };
    case "theme": return { ...s, theme: a.theme };
    case "wireframe": return { ...s, wireframe: a.on };
    case "gp": return { ...s, gpId: a.id };
    case "done": {
      const cur = new Set(s.done[a.gp] ?? []); a.ids.forEach((i) => cur.add(i));
      const sel = (s.plannerSel[a.gp] ?? []).filter((i) => !cur.has(i));
      return { ...s, done: { ...s.done, [a.gp]: [...cur] }, plannerSel: { ...s.plannerSel, [a.gp]: sel }, evidence: { ...s.evidence, ...(a.evidence ?? {}) } };
    }
    case "undone": return { ...s, done: { ...s.done, [a.gp]: (s.done[a.gp] ?? []).filter((i) => i !== a.id) } };
    case "plannerSel": return { ...s, plannerSel: { ...s.plannerSel, [a.gp]: a.ids } };
    case "sabha": return { ...s, sabha: { ...s.sabha, [a.gp]: a.draft } };
    case "ask": return { ...s, askOpen: a.open, askQ: a.q === undefined ? s.askQ : a.q };
    case "demo": {
      if (a.step === null) return { ...s, demoStep: null, demoStarted: null };
      // Starting the demo resets session data so every run tells the same story.
      if (s.demoStep === null) return { ...initial(), askOpen: false, lang: s.lang, theme: s.theme, wireframe: s.wireframe, demoStep: a.step, demoStarted: Date.now(), revision: s.revision + 1 };
      return { ...s, demoStep: a.step };
    }
    case "sabhaAutofill": return { ...s, sabhaAutofill: a.gp };
    case "reset": return { ...initial(), askOpen: false, lang: s.lang, theme: s.theme, wireframe: s.wireframe, regime: s.regime, role: s.role, gpId: heroUnit(s.regime), demoStep: s.demoStep, demoStarted: s.demoStarted, revision: s.revision + 1 };
  }
}

interface Ctx { s: AppState; d: (a: Act) => void; t: TFn }
const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [s, d] = useReducer(reducer, undefined, initial);
  useEffect(() => { try { localStorage.setItem("pos.lang", s.lang); } catch { /* storage blocked */ } }, [s.lang]);
  useEffect(() => {
    const el = document.documentElement;
    if (s.theme === "system") el.removeAttribute("data-theme"); else el.setAttribute("data-theme", s.theme);
    el.setAttribute("data-wireframe", String(s.wireframe));
    el.lang = s.lang === "as" ? "as" : "en";
  }, [s.theme, s.wireframe, s.lang]);
  const t = useMemo(() => makeT(s.lang, s.regime), [s.lang, s.regime]);
  const value = useMemo(() => ({ s, d, t }), [s, t]);
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): Ctx {
  const c = useContext(AppCtx); if (!c) throw new Error("useApp outside AppProvider"); return c;
}
export function useT(): TFn { return useApp().t; }

/** Dispatch helper that is stable across renders. */
export function useDispatch() { const { d } = useApp(); return useCallback(d, [d]); }
