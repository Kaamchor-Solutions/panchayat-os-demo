// S15 phone app: the scripted voice tree is complete and quotes the engine.
import { describe, expect, it } from "vitest";
import { CAT, gpById } from "../src/data";
import { compositeOf, gradeOf, pathToNextGrade } from "../src/engine/pai";
import { HERO_GP, HERO_VCDC } from "../src/config";
import { VOICE, VOICE_ROOTS, num, voiceById, voiceContext, type Labels } from "../src/phone/script";

const labels: Labels = { sabha: "Gaon Sabha", regime: "PRD" };

describe("phone voice script", () => {
  it("every follow-up exists and every node speaks both languages", () => {
    expect(VOICE_ROOTS.length).toBeGreaterThanOrEqual(5);
    for (const n of VOICE) {
      for (const f of n.follow) expect(voiceById.has(f), `${n.id} -> ${f}`).toBe(true);
      for (const id of [HERO_GP, HERO_VCDC]) {
        const c = voiceContext(id, []);
        for (const lang of ["en", "as"] as const) {
          expect(n.q(lang, labels).length, n.id).toBeGreaterThan(3);
          expect(n.a(lang, c, labels), `${n.id} ${lang}`).not.toMatch(/undefined|NaN|\{\w+\}/);
        }
        // Assamese answers use Assamese script and digits only.
        expect(n.a("as", c, labels), n.id).not.toMatch(/[0-9]/);
      }
    }
  });

  it("score answer for the hero GP matches the engine", () => {
    const lite = gpById.get(HERO_GP)!;
    const score = compositeOf(CAT, lite.ind); const path = pathToNextGrade(CAT, lite.ind);
    const c = voiceContext(HERO_GP, []);
    const a = voiceById.get("score")!.a("en", c, labels);
    expect(a).toContain(`Your score is ${Math.round(score)}, grade ${gradeOf(score)}`);
    expect(a).toContain(`Finish ${path.actions.length} tasks and you reach grade B`);
    expect(voiceById.get("path")!.a("en", c, labels)).toContain(`About ${path.totalDays} days`);
    expect(voiceById.get("score")!.a("as", c, labels)).toContain(num("as", Math.round(score)));
  });

  it("marking the first task done moves the next answer on", () => {
    const c0 = voiceContext(HERO_GP, []);
    const c1 = voiceContext(HERO_GP, [c0.first!]);
    expect(c1.score).toBeGreaterThan(c0.score);
    expect(c1.first).not.toBe(c0.first);
  });
});
