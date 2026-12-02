// Precomputed per-unit statistics for officer views (state, district, block).
import { applyActions, gradeOf, unitHash, pathToNextGrade, statePortfolio, themeScores, type PortfolioParams, type Path } from "../engine/pai";
import type { GradeCode, PanchayatLite, Regime } from "../types";
import { CAT, details, districtsIn, freshness, gps, sources, unitsIn } from ".";
import { compliance, type Compliance } from "./derive";
import { daysSince } from "../lib/format";
import { STALE_DAYS } from "../config";

export interface UnitStat {
  g: PanchayatLite; composite: number; grade: GradeCode; themes: number[]; comp: Compliance;
  weakestTheme: number; delta: number;
}

function statOf(g: PanchayatLite, ind: number[]): UnitStat {
  const themes = themeScores(CAT, ind);
  const composite = themes.reduce((a, b) => a + b, 0) / 9;
  return {
    g, composite, grade: gradeOf(composite), themes, comp: compliance(CAT, ind, g.ind, details[g.id] ?? null, unitHash("osr-growth:" + g.id) < 0.1 + ind[CAT.index.get("T8-osr-per-household")!] / 500),
    weakestTheme: themes.indexOf(Math.min(...themes)) + 1, delta: composite - g.base,
  };
}

const cache = new Map<string, UnitStat>();
export function unitStat(g: PanchayatLite): UnitStat {
  let s = cache.get(g.id); if (!s) { s = statOf(g, g.ind); cache.set(g.id, s); } return s;
}
/** Stat with session actions applied (only for units the user changed). */
export function liveStat(g: PanchayatLite, done: string[] | undefined): UnitStat {
  return done?.length ? statOf(g, applyActions(CAT, g.ind, done)) : unitStat(g);
}

const pathCache = new Map<string, Path>();
export function pathOf(g: PanchayatLite): Path {
  let p = pathCache.get(g.id); if (!p) { p = pathToNextGrade(CAT, g.ind); pathCache.set(g.id, p); } return p;
}

export function gradeCounts(list: { grade: GradeCode }[]): Record<GradeCode, number> {
  const c: Record<GradeCode, number> = { "A+": 0, A: 0, B: 0, C: 0, D: 0 };
  for (const x of list) c[x.grade]++; return c;
}
export function baselineCounts(list: PanchayatLite[]): Record<GradeCode, number> {
  const c: Record<GradeCode, number> = { "A+": 0, A: 0, B: 0, C: 0, D: 0 };
  for (const g of list) c[gradeOf(g.base)]++; return c;
}

const portfolioCache = new Map<string, ReturnType<typeof statePortfolio>>();
export function portfolio(list: PanchayatLite[], key: string, params: PortfolioParams) {
  const k = key + JSON.stringify(params);
  let r = portfolioCache.get(k);
  if (!r) { r = statePortfolio(CAT, list.map((g) => ({ id: g.id, blockId: g.blockId, ind: g.ind })), params); portfolioCache.set(k, r); }
  return r;
}

export const COMPLIANCE_KEYS = ["planUploaded", "provisionalAccounts", "sabha", "osrOk", "paiValidated"] as const;
export type ComplianceKey = (typeof COMPLIANCE_KEYS)[number];
export function meets(c: Compliance, k: ComplianceKey): boolean {
  // League table counts a GP when at least two Gaon Sabhas met quorum this year.
  return k === "sabha" ? c.sabhaWithQuorumThisYear >= 2 : (c[k] as boolean);
}

export interface DistrictRow { id: string; name: string; gps: number; avg: number; themes: number[]; rates: Record<ComplianceKey, number>; overall: number; isPilot: boolean }
const districtRowCache = new Map<Regime, DistrictRow[]>();
export function districtRows(regime: Regime): DistrictRow[] {
  const hit = districtRowCache.get(regime); if (hit) return hit;
  const rows = districtsIn(regime).map((d) => {
    const st = gps.filter((g) => g.districtId === d.id).map(unitStat);
    const n = st.length;
    const themes = Array.from({ length: 9 }, (_, i) => st.reduce((a, s) => a + s.themes[i], 0) / n);
    const rates = Object.fromEntries(COMPLIANCE_KEYS.map((k) => [k, st.filter((s) => meets(s.comp, k)).length / n])) as Record<ComplianceKey, number>;
    const overall = COMPLIANCE_KEYS.reduce((a, k) => a + rates[k], 0) / COMPLIANCE_KEYS.length;
    return { id: d.id, name: d.name, gps: n, avg: st.reduce((a, s) => a + s.composite, 0) / n, themes, rates, overall, isPilot: d.isPilot };
  });
  districtRowCache.set(regime, rows); return rows;
}

/** Share of units with data under 90 days old, per registry source, weighted by district size. */
export function freshnessShares(regime: Regime, districtId?: string): { id: string; name: string; share: number | null; kind: "live" | "planned" | "reference" }[] {
  const ds = districtsIn(regime).filter((d) => !districtId || d.id === districtId);
  const total = ds.reduce((a, d) => a + d.gpCount, 0);
  return sources.map((s) => {
    if (s.access === "planned") return { id: s.id, name: s.name, share: null, kind: "planned" as const };
    if (s.reference) return { id: s.id, name: s.name, share: null, kind: "reference" as const };
    const share = ds.reduce((a, d) => a + (freshness.find((f) => f.districtId === d.id)?.fresh[s.id] ?? 0) * d.gpCount, 0) / total;
    return { id: s.id, name: s.name, share, kind: "live" as const };
  });
}

/** Pilot-level freshness from detail records (block view). */
export function pilotFreshness(ids: string[]) {
  return sources.filter((s) => s.access !== "planned" && !s.reference).map((s) => {
    const n = ids.filter((id) => { const v = details[id]?.dataFreshness[s.id]; return v && daysSince(v) <= STALE_DAYS; }).length;
    return { id: s.id, name: s.name, share: ids.length ? n / ids.length : 0 };
  });
}

export const regimeUnits = (regime: Regime) => unitsIn(regime);
