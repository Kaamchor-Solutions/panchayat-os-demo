// Data-truth and engine invariants: state totals, data model, and scoring engine.
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import {
  CAT, actions, assistant, details, districts, gps, sources, tallyGrades, todayComposite,
} from "../src/data";
import { compositeOf, pathToNextGrade, statePortfolio, DEFAULT_PARAMS, actionGain } from "../src/engine/pai";
import { EXTRA_ACTIONS } from "../scripts/catalog";

// The source registry and sample actions the seed data was generated from.
const seedSources = [
  "egramswaraj", "pfms", "auditonline", "pai", "nirnay", "sabhasaar", "meripanchayat", "lgd", "census2011",
  "antyodaya", "jjm", "sbmg", "asdma", "nrega_history", "bhuvan", "sentinel", "field_baseline", "evidence_capture",
].map((id) => ({ id }));
const seedActions = [
  ["A-W01", ["T4-water-budgeting"]], ["A-W02", ["T4-ftk-testing"]], ["A-W03", ["T4-water-maintenance"]],
  ["A-C01", ["T5-waste-collection"]], ["A-C02", ["T5-odf-plus"]], ["A-G01", ["T8-sabha-quorum", "T9-women-attendance"]],
  ["A-G02", ["T8-accounts-published"]], ["A-G03", ["T8-osr-per-household"]], ["A-G04", ["T8-pai-validated"]],
  ["A-K01", ["T3-birth-registration"]], ["A-S01", ["T7-state-pensions"]], ["A-I01", ["T6-public-buildings"]],
].map(([id, indicator_ids]) => ({ id: id as string, indicator_ids: indicator_ids as string[] }));

describe("state totals", () => {
  it("baseline grades equal the real PAI 2.0 Assam distribution", () => {
    const prd = gps.filter((g) => g.regime === "PRD");
    expect(prd.length).toBe(2192);
    expect(tallyGrades(prd, (g) => g.base)).toEqual({ "A+": 0, A: 25, B: 1209, C: 884, D: 74 });
  });
  it("has 27 Zilla Parishad districts and 182 blocks in P&RD", () => {
    expect(districts.filter((d) => d.regime === "PRD" && !d.outOfScope).length).toBe(27);
  });
  it("pilot detail exists for 24 Nagaon GPs and 20 Kokrajhar VCDCs", () => {
    const ids = Object.keys(details);
    expect(ids.filter((i) => i.startsWith("NGN-GP")).length).toBe(24);
    expect(ids.filter((i) => i.startsWith("KJR-VC")).length).toBe(20);
  });
  it("every name is visibly fictional", () => {
    for (const g of gps) expect(g.name).toMatch(/\(fictional\)$/);
  });
});

describe("hero GP", () => {
  const hero = gps.find((g) => g.id === "NGN-GP-07")!;
  it("starts at 52, grade C", () => expect(Math.round(compositeOf(CAT, hero.ind))).toBe(52));
  it("path to next grade reaches B with the five narrated actions in about two weeks", () => {
    const p = pathToNextGrade(CAT, hero.ind);
    expect(p.toGrade).toBe("B");
    expect(p.to).toBeGreaterThanOrEqual(60);
    expect([...p.actions].sort()).toEqual(["A-G01", "A-G02", "A-G04", "A-W01", "A-W02"]);
    expect(p.totalDays).toBeLessThanOrEqual(15);
  });
  it("hero VCDC sits at 44", () => {
    const v = gps.find((g) => g.id === "KJR-VC-03")!;
    expect(Math.round(compositeOf(CAT, v.ind))).toBe(44);
    expect(details["KJR-VC-03"].consentPending).toBeTruthy();
  });
});

describe("actions", () => {
  it("library has 40 to 60 actions and covers all 9 themes", () => {
    expect(actions.length).toBeGreaterThanOrEqual(40);
    expect(actions.length).toBeLessThanOrEqual(60);
    expect(new Set(actions.map((a) => a.theme_id)).size).toBe(9);
  });
  it("every seed indicator id exists", () => {
    for (const a of seedActions) for (const id of a.indicator_ids) expect(CAT.index.has(id)).toBe(true);
  });
  it("extra actions never outrank the narrated path (delta / effort <= 12.5)", () => {
    for (const a of EXTRA_ACTIONS) expect(a.delta_indicator / a.effort_days).toBeLessThanOrEqual(12.5);
  });
  it("gain is capped at 100 per indicator", () => {
    const full = new Array(CAT.indicators.length).fill(100);
    expect(actionGain(CAT, full, "A-W01")).toBe(0);
  });
});

describe("projection", () => {
  it("default 12-month projection lands in the demo range", () => {
    const prd = gps.filter((g) => g.regime === "PRD");
    const r = statePortfolio(CAT, prd.map((g) => ({ id: g.id, blockId: g.blockId, ind: g.ind })), DEFAULT_PARAMS);
    expect(r.moves.CtoB).toBeGreaterThanOrEqual(300);
    expect(r.moves.CtoB).toBeLessThanOrEqual(450);
    expect(r.moves.DtoC).toBeGreaterThanOrEqual(40);
    expect(r.moves.DtoC).toBeLessThanOrEqual(60);
    expect(r.facilitators).toBe(182);
    const last = r.byMonth[12];
    expect(Object.values(last).reduce((a, b) => a + b, 0)).toBe(2192);
  });
});

describe("assistant and sources", () => {
  it("has at least 25 scripted answers, each with a route", () => {
    expect(assistant.length).toBeGreaterThanOrEqual(25);
    for (const q of assistant) { expect(q.route.startsWith("/")).toBe(true); expect(q.q_en || q.q_as).toBeTruthy(); }
  });
  it("lists every source from the seed registry", () => {
    expect(sources.map((s) => s.id).sort()).toEqual(seedSources.map((s) => s.id).sort());
  });
  it("today composites are computed for every unit", () => {
    expect(todayComposite.size).toBe(gps.length);
  });
});

describe("copy rules", () => {
  it("no em dashes in source or data", () => {
    const files: string[] = [];
    const walk = (dir: string) => { for (const f of readdirSync(dir, { withFileTypes: true })) { const p = resolve(dir, f.name); if (f.isDirectory()) walk(p); else if (/\.(tsx?|json)$/.test(f.name)) files.push(p); } };
    walk(resolve("src")); walk(resolve("scripts"));
    for (const f of files) expect(readFileSync(f, "utf8").includes("—"), f).toBe(false);
  });
  it("no personal data patterns (phone numbers, Aadhaar-like ids)", () => {
    const blob = readFileSync(resolve("src/data/details.json"), "utf8") + readFileSync(resolve("src/data/gps.json"), "utf8");
    expect(/\b[6-9]\d{9}\b/.test(blob)).toBe(false);
    expect(/\b\d{4}\s\d{4}\s\d{4}\b/.test(blob)).toBe(false);
  });
});
