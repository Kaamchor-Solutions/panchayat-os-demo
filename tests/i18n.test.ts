// Assamese coverage for navigation, headings, buttons and the hero GP home (acceptance item).
import { describe, expect, it } from "vitest";
import en from "../src/i18n/en.json";
import { hasAssamese, makeT } from "../src/i18n";

const PREFIXES = ["nav.", "top.", "home.", "common.", "deadline.", "grade.", "role.", "owner.", "evidence.", "planner.", "phone."];
const HEADING = /\.(title|schedule|notice|attendance|resolutions|minutes|anchor|tracker|validation|consent|history|osr|leases|drive|receipt|conditions|ledger|close|audit|water|flood|pbr|aesa|satellite|list|works|legend|inputs|envelope|draft|export|download|route|tickets|workload|devices|noVisitTitle|map|distribution|freshness|projection|movers|atRisk|league|heatmap|fastest|table|blocksTitle|send|publish|import|anchorButton|pathButton|library|awards)$/;

describe("Assamese coverage", () => {
  it("covers navigation, headings, buttons and GP home strings", () => {
    const missing = Object.keys(en).filter((k) => (PREFIXES.some((p) => k.startsWith(p)) || HEADING.test(k)) && !hasAssamese(k));
    expect(missing).toEqual([]);
  });
  it("regime toggle swaps labels", () => {
    const prd = makeT("en", "PRD"); const btr = makeT("en", "BTR");
    expect(prd("nav.sabha")).toBe("Gaon Sabha"); expect(btr("nav.sabha")).toBe("Village Council meeting");
    expect(prd("role.ceo_zp")).toContain("Zilla Parishad"); expect(btr("role.ceo_zp")).toContain("BTC");
    expect(btr("state.projectedTile")).toContain("VCDCs");
    expect(makeT("as", "BTR")("nav.sabha")).toBe("গাঁও পৰিষদৰ সভা");
  });
  it("no unresolved placeholders in English", () => {
    for (const regime of ["PRD", "BTR"] as const) {
      const t = makeT("en", regime);
      for (const k of Object.keys(en)) expect(t(k, { n: 1, g: "B", days: 1, cost: "x", from: 1, to: 2, now: 1, sim: 1, a: 1, b: 1, band: 75, d: "x", s: "x", m: 1, cb: 1, dc: 1, c: 1, f: 1, total: 1, cd: 1, zp: 27, ap: 182, date: "x", worst: "x", need: "x", w: 1, gap: "x", target: 1, basic: "x", perf: "x", r: "x", p: "x", v: "x", last: 1, min: 1, max: 1, col: 1, max2: 1 }), k).not.toMatch(/\{\w+\}/);
    }
  });
});
