// Live view of one GP or VCDC: seed indicators plus actions marked done in this session.
import { useMemo } from "react";
import { applyActions, gradeOf, themeScores } from "../engine/pai";
import { CAT, blockById, details, districtById, facilitatorById, gpById } from "../data";
import { compliance } from "../data/derive";
import { useApp } from "./app";

export function useUnit(id?: string) {
  const { s } = useApp();
  const gpId = id ?? s.gpId;
  const done = s.done[gpId];
  return useMemo(() => {
    const lite = gpById.get(gpId)!;
    const detail = details[gpId] ?? null;
    const doneIds = done ?? [];
    const ind = doneIds.length ? applyActions(CAT, lite.ind, doneIds) : lite.ind;
    const themes = themeScores(CAT, ind);
    const composite = themes.reduce((a, b) => a + b, 0) / 9;
    const seedThemes = themeScores(CAT, lite.ind);
    const seedComposite = seedThemes.reduce((a, b) => a + b, 0) / 9;
    return {
      id: gpId, lite, detail, ind, baseInd: lite.ind, done: doneIds, themes, composite, grade: gradeOf(composite),
      seedComposite, seedThemes, baseline: lite.base, baselineGrade: gradeOf(lite.base),
      district: districtById.get(lite.districtId)!, block: blockById.get(lite.blockId)!,
      facilitator: detail ? facilitatorById.get(detail.facilitatorId) ?? null : null,
      compliance: compliance(CAT, ind, lite.ind, detail),
    };
  }, [gpId, done]);
}
export type Unit = ReturnType<typeof useUnit>;
