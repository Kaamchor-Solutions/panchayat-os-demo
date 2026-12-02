// Typed access to the generated seed data (src/data/*.json, committed as generated).
import { buildCatalog, compositeOf, gradeOf } from "../engine/pai";
import type {
  Action, Block, DataSource, District, DistrictFreshness, Facilitator, GradeCode, Indicator, PanchayatDetail,
  PanchayatLite, QA, Regime, Theme,
} from "../types";
import themesJson from "./themes.json";
import indicatorsJson from "./indicators.json";
import actionsJson from "./actions.json";
import districtsJson from "./districts.json";
import blocksJson from "./blocks.json";
import facilitatorsJson from "./facilitators.json";
import gpsJson from "./gps.json";
import detailsJson from "./details.json";
import freshnessJson from "./freshness.json";
import sourcesJson from "./sources.json";
import assistantJson from "./assistant.json";
import factsJson from "./facts.json";
import metaJson from "./meta.json";
import { STALE_DAYS } from "../config";
import { daysSince } from "../lib/format";

export const themes = themesJson as Theme[];
export const indicators = indicatorsJson as Indicator[];
export const actions = actionsJson as Action[];
export const CAT = buildCatalog(indicators, actions);
export const districts = districtsJson as District[];
export const blocks = blocksJson as Block[];
export const facilitators = facilitatorsJson as Facilitator[];
export const gps = gpsJson as PanchayatLite[];
export const details = detailsJson as unknown as Record<string, PanchayatDetail>;
export const freshness = freshnessJson as DistrictFreshness[];
export const sources = (sourcesJson as { sources: (DataSource & { reference: boolean })[] }).sources;
const extraNames = (sourcesJson as { extraNames: Record<string, string> }).extraNames;
export const assistant = assistantJson as QA[];
export const facts = factsJson;
export const meta = metaJson;

export const gpById = new Map(gps.map((g) => [g.id, g]));
export const districtById = new Map(districts.map((d) => [d.id, d]));
export const blockById = new Map(blocks.map((b) => [b.id, b]));
export const facilitatorById = new Map(facilitators.map((f) => [f.id, f]));
export const sourceById = new Map(sources.map((s) => [s.id, s]));
export const indicatorById = new Map(indicators.map((i) => [i.id, i]));
export const actionById = CAT.actionById;

export const sourceName = (id: string) => sourceById.get(id)?.name ?? extraNames[id] ?? id;
export const isRegistrySource = (id: string) => sourceById.has(id);
export const isStale = (iso: string | null | undefined) => !iso || daysSince(iso) > STALE_DAYS;

export const unitsIn = (regime: Regime) => gps.filter((g) => g.regime === regime);
export const unitsInDistrict = (id: string) => gps.filter((g) => g.districtId === id);
export const unitsInBlock = (id: string) => gps.filter((g) => g.blockId === id);
export const districtsIn = (regime: Regime) => districts.filter((d) => d.regime === regime && !d.outOfScope);
export const blocksInDistrict = (id: string) => blocks.filter((b) => b.districtId === id);

// Today's composite per unit (static seed values; live changes are applied per GP in useUnit).
export const todayComposite = new Map(gps.map((g) => [g.id, compositeOf(CAT, g.ind)]));
export const todayGrade = (id: string): GradeCode => gradeOf(todayComposite.get(id)!);

export function tallyGrades(list: PanchayatLite[], f: (g: PanchayatLite) => number): Record<GradeCode, number> {
  const c: Record<GradeCode, number> = { "A+": 0, A: 0, B: 0, C: 0, D: 0 };
  for (const g of list) c[gradeOf(f(g))]++;
  return c;
}

/** Real PAI 2.0 Assam totals, used as plain statements in the UI. */
export const REAL_TOTALS = {
  gps: facts.pai2.assam.gps, "A+": facts.pai2.assam["A+"], A: facts.pai2.assam.A, B: facts.pai2.assam.B, C: facts.pai2.assam.C, D: facts.pai2.assam.D,
  source: facts.pai2.source, fy: facts.pai2.fy, released: facts.pai2.released,
};
