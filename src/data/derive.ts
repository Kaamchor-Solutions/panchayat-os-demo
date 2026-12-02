// Pure derivations shared by the app and the seed generator.
// Compliance flags and display values are derived from indicator scores, so
// marking an action done flips the matching checklist rows live.

import type { Catalog } from "../engine/pai";
import type { Indicator, PanchayatDetail } from "../types";

export const OSR_TARGET = 1200;          // ₹ per household (16th FC performance grant)
export const OSR_GROWTH_TARGET = 10;     // % a year; prototype assumption for the "set growth rate"

export function score(cat: Catalog, ind: number[], id: string): number { return ind[cat.index.get(id)!]; }

export function sabhasWithQuorum(s: number): number { return Math.floor((s * 4) / 100); }

export function osrPerHousehold(cat: Catalog, ind: number[], base: number[] | null, detail?: PanchayatDetail | null): number {
  const s = score(cat, ind, "T8-osr-per-household");
  if (detail && base) return Math.round(detail.osr.perHousehold + (s - score(cat, base, "T8-osr-per-household")) * (OSR_TARGET / 100));
  return Math.round((s * OSR_TARGET) / 100);
}

export interface Compliance {
  planUploaded: boolean; provisionalAccounts: boolean; auditedAccounts: boolean;
  sabhaWithQuorumThisYear: number; paiValidated: boolean; osrOk: boolean; osrPerHousehold: number;
}
export function compliance(cat: Catalog, ind: number[], base: number[] | null, detail?: PanchayatDetail | null, osrGrowthOk = false): Compliance {
  const acc = score(cat, ind, "T8-accounts-published");
  const osr = osrPerHousehold(cat, ind, base, detail);
  const growth = detail ? detail.osr.growthPct >= OSR_GROWTH_TARGET : osrGrowthOk;
  return {
    planUploaded: score(cat, ind, "T8-plan-uploaded") >= 60,
    provisionalAccounts: acc >= 50,
    auditedAccounts: acc >= 90,
    sabhaWithQuorumThisYear: sabhasWithQuorum(score(cat, ind, "T8-sabha-quorum")),
    paiValidated: score(cat, ind, "T8-pai-validated") >= 50,
    osrOk: osr >= OSR_TARGET || growth,
    osrPerHousehold: osr,
  };
}

/** Human-readable raw value for an indicator score ("3 of 11 sources tested"). */
export function rawValue(d: Indicator, s: number, osrValue?: number): string {
  switch (d.raw) {
    case "pct": return `${Math.round(s)}% ${d.unit ?? ""}`.trim();
    case "yesno": return s >= 60 ? "Yes" : s >= 25 ? "Started, not complete" : "No";
    case "count": return `${Math.round((s * (d.total ?? 10)) / 100)} of ${d.total} ${d.unit ?? ""}`.trim();
    case "sabha": return `${sabhasWithQuorum(s)} of 4 ${d.unit ?? ""}`.trim();
    case "inr": return `₹${(osrValue ?? Math.round((s * OSR_TARGET) / 100)).toLocaleString("en-IN")} ${d.unit ?? ""}`.trim();
  }
}
