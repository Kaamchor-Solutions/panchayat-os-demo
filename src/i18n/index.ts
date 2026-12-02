// Tiny in-house i18n. English is the fallback for every key.
// Assamese = seed strings in src/data/i18n.as.json + drafts in as.json.
// Bodo is a placeholder: English text plus a "[Bodo translation pending]" marker.

import en from "./en.json";
import asDraft from "./as.json";
import asSeed from "../data/i18n.as.json";
import labels from "./labels.json";
import type { Lang, Regime } from "../types";

type Dict = Record<string, string>;
const { _note: _a, disclaimer, ...seedRest } = asSeed as Dict;
// Draft keys win only where they add regime placeholders (nav.sabha -> "{sabha}").
const AS: Dict = { ...seedRest, ...(asDraft as Dict), "footer.disclaimer": disclaimer };
const EN: Dict = en as Dict;

export type TFn = (key: string, vars?: Record<string, string | number>) => string;

export function makeT(lang: Lang, regime: Regime): TFn {
  const dict = lang === "as" ? AS : EN;
  const lab = (labels as unknown as Record<Regime, Record<string, Dict>>)[regime][lang === "as" ? "as" : "en"];
  return (key, vars) => {
    let s = dict[key] ?? EN[key] ?? key;
    s = s.replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : lab[k] ?? m));
    return s;
  };
}

/** True when a key has a reviewed-or-draft Assamese string (used by coverage tests). */
export function hasAssamese(key: string): boolean { return key in AS; }
export const EN_KEYS = Object.keys(EN);
