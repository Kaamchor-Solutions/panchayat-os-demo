import { describe, expect, it } from "vitest";
import { assistant } from "../src/data";
import { matchQuestion } from "../src/ask/AskPanel";

describe("scripted assistant", () => {
  it("every scripted question matches its own answer", () => {
    for (const q of assistant) {
      for (const text of [q.q_en, q.q_as].filter(Boolean) as string[]) expect(matchQuestion(text)?.id, text).toBe(q.id);
    }
  });
  it("paraphrases find the right answer", () => {
    expect(matchQuestion("fastest way to reach grade B")?.q_en).toMatch(/fastest way to grade B/);
    expect(matchQuestion("why is water score low")?.q_en).toMatch(/Water Sufficient/);
    expect(matchQuestion("which GPs missed the plan deadline in my block")?.q_en).toMatch(/missed the plan deadline/);
  });
  it("unrelated input gets no answer", () => {
    expect(matchQuestion("cricket score today")).toBeNull();
  });
});
