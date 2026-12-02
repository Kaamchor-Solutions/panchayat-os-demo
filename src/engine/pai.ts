// PAI scoring and projection engine.
// Simplified prototype method: theme = mean of indicators, composite = mean of themes.
// Pure functions only, shared by the app and the tests.

import type { Action, GradeCode, Indicator } from "../types";

export const GRADE_BANDS: { code: GradeCode; label: string; min: number }[] = [
  { code: "A+", label: "Achiever", min: 90 },
  { code: "A", label: "Front Runner", min: 75 },
  { code: "B", label: "Performer", min: 60 },
  { code: "C", label: "Aspirant", min: 40 },
  { code: "D", label: "Beginner", min: 0 },
];
export const GRADE_ORDER: GradeCode[] = ["D", "C", "B", "A", "A+"];

export function gradeOf(composite: number): GradeCode {
  for (const b of GRADE_BANDS) if (composite >= b.min) return b.code;
  return "D";
}
export function gradeRank(g: GradeCode): number { return GRADE_ORDER.indexOf(g); }
export function nextGrade(g: GradeCode): GradeCode | null {
  const i = gradeRank(g); return i < GRADE_ORDER.length - 1 ? GRADE_ORDER[i + 1] : null;
}
export function gradeMin(g: GradeCode): number { return GRADE_BANDS.find((b) => b.code === g)!.min; }
export function gradeLabel(g: GradeCode): string { return GRADE_BANDS.find((b) => b.code === g)!.label; }

/** Precomputed lookups so per-action gains are O(indicators touched). */
export interface Catalog {
  indicators: Indicator[];
  actions: Action[];
  index: Map<string, number>;          // indicator id -> position in `ind`
  themeOfPos: number[];                // position -> theme index 0..8
  themeSize: number[];                 // theme index -> indicator count
  actionById: Map<string, Action>;
  actionPos: Map<string, number[]>;    // action id -> indicator positions
}

export function buildCatalog(indicators: Indicator[], actions: Action[]): Catalog {
  const index = new Map(indicators.map((d, i) => [d.id, i]));
  const themeOfPos = indicators.map((d) => d.themeId - 1);
  const themeSize = Array.from({ length: 9 }, (_, t) => themeOfPos.filter((x) => x === t).length);
  const actionPos = new Map<string, number[]>();
  for (const a of actions) {
    actionPos.set(a.id, a.indicator_ids.map((id) => {
      const p = index.get(id);
      if (p === undefined) throw new Error(`Action ${a.id} references unknown indicator ${id}`);
      return p;
    }));
  }
  return { indicators, actions, index, themeOfPos, themeSize, actionById: new Map(actions.map((a) => [a.id, a])), actionPos };
}

export function themeScores(cat: Catalog, ind: number[]): number[] {
  const sums = new Array(9).fill(0);
  for (let i = 0; i < ind.length; i++) sums[cat.themeOfPos[i]] += ind[i];
  return sums.map((s, t) => s / cat.themeSize[t]);
}
export function compositeOf(cat: Catalog, ind: number[]): number {
  const t = themeScores(cat, ind);
  return t.reduce((a, b) => a + b, 0) / 9;
}

/** Orders actions so prerequisites come first; prerequisites not in the list are ignored. */
export function topologicalOrder(cat: Catalog, ids: string[]): string[] {
  const want = new Set(ids); const out: string[] = []; const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id) || !want.has(id)) return; seen.add(id);
    for (const p of cat.actionById.get(id)?.prerequisites ?? []) visit(p);
    out.push(id);
  };
  ids.forEach(visit);
  return out;
}

/** Adds the prerequisites (recursively) an action needs, skipping those already done. */
export function withPrerequisites(cat: Catalog, ids: string[], done: Iterable<string> = []): string[] {
  const doneSet = new Set(done); const out = new Set<string>();
  const add = (id: string) => {
    if (out.has(id) || doneSet.has(id)) return;
    for (const p of cat.actionById.get(id)?.prerequisites ?? []) add(p);
    out.add(id);
  };
  ids.forEach(add);
  return [...out];
}

export function applyActions(cat: Catalog, ind: number[], ids: string[]): number[] {
  const next = ind.slice();
  for (const id of topologicalOrder(cat, ids)) {
    const a = cat.actionById.get(id); if (!a) continue;
    for (const p of cat.actionPos.get(id)!) next[p] = Math.min(100, next[p] + a.delta_indicator);
  }
  return next;
}

export interface Projection {
  composite: number; grade: GradeCode; deltaComposite: number;
  themes: number[]; themeDeltas: number[]; ind: number[];
}
export function projectGP(cat: Catalog, ind: number[], selected: string[]): Projection {
  const before = themeScores(cat, ind);
  const next = applyActions(cat, ind, selected);
  const after = themeScores(cat, next);
  const c0 = before.reduce((a, b) => a + b, 0) / 9;
  const c1 = after.reduce((a, b) => a + b, 0) / 9;
  return { composite: c1, grade: gradeOf(c1), deltaComposite: c1 - c0, themes: after, themeDeltas: after.map((v, i) => v - before[i]), ind: next };
}

/** Composite points one action adds on top of `ind` (fast path, no allocation). */
export function actionGain(cat: Catalog, ind: number[], id: string): number {
  const a = cat.actionById.get(id)!; let g = 0;
  for (const p of cat.actionPos.get(id)!) g += (Math.min(100, ind[p] + a.delta_indicator) - ind[p]) / cat.themeSize[cat.themeOfPos[p]];
  return g / 9;
}

export interface Path {
  actions: string[]; totalDays: number; totalCost: number;
  from: number; to: number; fromGrade: GradeCode; toGrade: GradeCode; reached: boolean;
}

/**
 * Greedy path to the next grade: repeatedly add the available action with the
 * highest composite gain per effort day, until the grade improves.
 * `done` actions count as already applied and satisfy prerequisites.
 * `filter` limits the library (used by theme-focus policies).
 */
export function pathToNextGrade(
  cat: Catalog, ind: number[], done: Iterable<string> = [],
  opts: { filter?: (a: Action) => boolean; maxSteps?: number } = {},
): Path {
  const doneSet = new Set(done);
  const cur = ind.slice();
  const from = compositeOf(cat, cur); const fromGrade = gradeOf(from);
  const target = nextGrade(fromGrade);
  const chosen: string[] = []; let days = 0; let cost = 0; let c = from;
  const maxSteps = opts.maxSteps ?? 30;
  if (!target) return { actions: [], totalDays: 0, totalCost: 0, from, to: from, fromGrade, toGrade: fromGrade, reached: false };
  const goal = gradeMin(target);
  while (c < goal && chosen.length < maxSteps) {
    let best: Action | null = null; let bestRatio = 0; let bestGain = 0;
    for (const a of cat.actions) {
      if (doneSet.has(a.id)) continue;
      if (opts.filter && !opts.filter(a)) continue;
      if (!a.prerequisites.every((p) => doneSet.has(p))) continue;
      const g = actionGain(cat, cur, a.id);
      if (g <= 1e-6) continue;
      const r = g / Math.max(0.5, a.effort_days);
      if (r > bestRatio + 1e-9) { best = a; bestRatio = r; bestGain = g; }
    }
    if (!best) break;
    for (const p of cat.actionPos.get(best.id)!) cur[p] = Math.min(100, cur[p] + best.delta_indicator);
    doneSet.add(best.id); chosen.push(best.id);
    days += best.effort_days; cost += best.cost_inr; c += bestGain;
  }
  const to = compositeOf(cat, cur);
  return { actions: chosen, totalDays: days, totalCost: cost, from, to, fromGrade, toGrade: gradeOf(to), reached: to >= goal };
}

/** Ranks the next best actions (gain per day) without requiring a grade change. */
export function nextBestActions(cat: Catalog, ind: number[], done: Iterable<string> = [], n = 5): { id: string; gain: number; ratio: number }[] {
  const path = pathToNextGrade(cat, ind, done, { maxSteps: n });
  if (path.actions.length >= n) return gainsAlong(cat, ind, path.actions);
  // Already at the top or path short: fill with best remaining by ratio.
  const doneSet = new Set([...done, ...path.actions]);
  const after = applyActions(cat, ind, path.actions);
  const rest = cat.actions
    .filter((a) => !doneSet.has(a.id) && a.prerequisites.every((p) => doneSet.has(p)))
    .map((a) => ({ id: a.id, gain: actionGain(cat, after, a.id) }))
    .filter((x) => x.gain > 1e-6)
    .map((x) => ({ ...x, ratio: x.gain / cat.actionById.get(x.id)!.effort_days }))
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, n - path.actions.length);
  return [...gainsAlong(cat, ind, path.actions), ...rest];
}
function gainsAlong(cat: Catalog, ind: number[], ids: string[]) {
  const cur = ind.slice();
  return ids.map((id) => {
    const gain = actionGain(cat, cur, id);
    const a = cat.actionById.get(id)!;
    for (const p of cat.actionPos.get(id)!) cur[p] = Math.min(100, cur[p] + a.delta_indicator);
    return { id, gain, ratio: gain / a.effort_days };
  });
}

// ---------------------------------------------------------------- portfolio

export type Policy = "fastest" | "lowest" | `theme:${number}`;
export interface PortfolioParams {
  facilitatorsPerBlock: number;   // default 1 (182 in P&RD)
  fieldDaysPerMonth: number;      // facilitator working days per month
  daysPerGPPerMonth: number;      // facilitator days each supported GP gets per month
  gpWorkDaysPerMonth: number;     // action effort days a supported GP completes per month
  completionShare: number;        // share of planned paths that get completed
  policy: Policy;
  months: number;
  focusGrades: GradeCode[];       // grades the facilitators work with (others are served on request)
}
export const DEFAULT_PARAMS: PortfolioParams = {
  facilitatorsPerBlock: 1, fieldDaysPerMonth: 20, daysPerGPPerMonth: 2,
  gpWorkDaysPerMonth: 3, completionShare: 0.6, policy: "fastest", months: 12, focusGrades: ["C", "D"],
};

export interface PortfolioGP { id: string; blockId: string; ind: number[] }
export interface PortfolioResult {
  byMonth: Record<GradeCode, number>[];      // index 0 = today
  moves: { CtoB: number; DtoC: number; BtoA: number; AtoAplus: number };
  movers: { id: string; from: GradeCode; to: GradeCode; month: number; gain: number }[];
  facilitators: number; supportedGPs: number;
}

/** Deterministic 0..1 hash so the same GPs complete on every run. */
export function unitHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/**
 * Illustrative 12-month projection. Each block's facilitators can support
 * floor(facilitators * fieldDays / daysPerGP) GPs at once. GPs queue by policy;
 * a supported GP works through its path at gpWorkDaysPerMonth. Of the GPs that
 * finish within the horizon, exactly `completionShare` of each starting grade
 * (chosen by a fixed hash) move up one grade. One grade step per GP.
 */
export function statePortfolio(cat: Catalog, gps: PortfolioGP[], params: PortfolioParams = DEFAULT_PARAMS): PortfolioResult {
  const counts = (): Record<GradeCode, number> => ({ "A+": 0, A: 0, B: 0, C: 0, D: 0 });
  const themeFilter = params.policy.startsWith("theme:") ? Number(params.policy.split(":")[1]) : null;
  const info = gps.map((g) => {
    const c = compositeOf(cat, g.ind);
    const p = pathToNextGrade(cat, g.ind, [], themeFilter ? { filter: (a) => a.theme_id === themeFilter || a.theme_id === 8 } : {});
    const t = themeFilter ? themeScores(cat, g.ind)[themeFilter - 1] : 0;
    return { g, c, grade: gradeOf(c), path: p, themeScore: t };
  });
  const byBlock = new Map<string, typeof info>();
  for (const x of info) { const l = byBlock.get(x.g.blockId) ?? []; l.push(x); byBlock.set(x.g.blockId, l); }

  const finalGrade = new Map(info.map((x) => [x.g.id, x.grade]));
  const moveMonth = new Map<string, number>();
  const slotsPerBlock = Math.max(1, Math.floor((params.facilitatorsPerBlock * params.fieldDaysPerMonth) / params.daysPerGPPerMonth));
  let supported = 0;
  const finished: { x: (typeof info)[number]; month: number }[] = [];

  for (const list of byBlock.values()) {
    const queue = list.filter((x) => x.path.reached && x.path.totalDays > 0 && params.focusGrades.includes(x.grade));
    queue.sort((a, b) => {
      if (params.policy === "lowest") return a.c - b.c;
      if (themeFilter) return a.themeScore - b.themeScore;
      return a.path.totalDays - b.path.totalDays || b.c - a.c;
    });
    // Simulate month by month with a fixed number of concurrent slots.
    const active: { x: (typeof queue)[number]; progress: number }[] = [];
    let qi = 0;
    for (let m = 1; m <= params.months; m++) {
      while (active.length < slotsPerBlock && qi < queue.length) { active.push({ x: queue[qi++], progress: 0 }); supported++; }
      for (let i = active.length - 1; i >= 0; i--) {
        const s = active[i];
        s.progress += params.gpWorkDaysPerMonth;
        if (s.progress >= s.x.path.totalDays) { finished.push({ x: s.x, month: m }); active.splice(i, 1); }
      }
    }
  }

  // Exactly completionShare of the finishers in each starting grade complete their actions.
  for (const g of GRADE_ORDER) {
    const cohort = finished.filter((f) => f.x.grade === g).sort((a, b) => unitHash("complete:" + a.x.g.id) - unitHash("complete:" + b.x.g.id));
    cohort.slice(0, Math.round(cohort.length * params.completionShare)).forEach((f) => {
      finalGrade.set(f.x.g.id, f.x.path.toGrade); moveMonth.set(f.x.g.id, f.month);
    });
  }

  const byMonth: Record<GradeCode, number>[] = [];
  for (let m = 0; m <= params.months; m++) {
    const c = counts();
    for (const x of info) {
      const mm = moveMonth.get(x.g.id);
      c[mm !== undefined && mm <= m ? finalGrade.get(x.g.id)! : x.grade]++;
    }
    byMonth.push(c);
  }
  const moves = { CtoB: 0, DtoC: 0, BtoA: 0, AtoAplus: 0 };
  const movers: PortfolioResult["movers"] = [];
  for (const x of info) {
    const to = finalGrade.get(x.g.id)!;
    if (to === x.grade) continue;
    if (x.grade === "C") moves.CtoB++; else if (x.grade === "D") moves.DtoC++;
    else if (x.grade === "B") moves.BtoA++; else if (x.grade === "A") moves.AtoAplus++;
    movers.push({ id: x.g.id, from: x.grade, to, month: moveMonth.get(x.g.id)!, gain: x.path.to - x.path.from });
  }
  const facilitators = byBlock.size * params.facilitatorsPerBlock;
  return { byMonth, moves, movers, facilitators, supportedGPs: supported };
}
