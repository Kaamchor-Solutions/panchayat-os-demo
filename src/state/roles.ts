import type { Regime, RoleId } from "../types";
import { HERO_GP, HERO_VCDC, PILOT_BTR, PILOT_PRD } from "../config";

export type Scope = "state" | "district" | "block" | "gp" | "centre";
export interface RoleDef { id: RoleId; regime: Regime | "both"; scope: Scope; device: "laptop" | "phone"; question: string }

export const ROLES: RoleDef[] = [
  { id: "commissioner", regime: "PRD", scope: "state", device: "laptop", question: "Which districts are moving, and where are we blind?" },
  { id: "ceo_zp", regime: "both", scope: "district", device: "laptop", question: "Which {gps} need help this month?" },
  { id: "bdo", regime: "both", scope: "block", device: "laptop", question: "Who missed a deadline?" },
  { id: "president", regime: "PRD", scope: "gp", device: "phone", question: "How do we move up a grade, and what do I do this week?" },
  { id: "secretary", regime: "both", scope: "gp", device: "phone", question: "What do I have to file, and by when?" },
  { id: "facilitator", regime: "both", scope: "centre", device: "phone", question: "Where do I go today?" },
  { id: "btc_em", regime: "BTR", scope: "state", device: "laptop", question: "Which districts are moving, and where are we blind?" },
  { id: "vcdc_chair", regime: "BTR", scope: "gp", device: "phone", question: "How do we move up a grade, and what do I do this week?" },
];
export const roleDef = (id: RoleId) => ROLES.find((r) => r.id === id)!;

/** Equivalent role when the regime toggle flips. */
export function roleForRegime(role: RoleId, regime: Regime): RoleId {
  if (regime === "BTR") return role === "commissioner" ? "btc_em" : role === "president" ? "vcdc_chair" : role;
  return role === "btc_em" ? "commissioner" : role === "vcdc_chair" ? "president" : role;
}
export function regimeForRole(role: RoleId, current: Regime): Regime {
  const r = roleDef(role).regime; return r === "both" ? current : r;
}

export const pilotDistrict = (regime: Regime) => (regime === "PRD" ? PILOT_PRD : PILOT_BTR);
export const pilotBlock = (regime: Regime) => `${pilotDistrict(regime)}-b01`;
export const heroUnit = (regime: Regime) => (regime === "PRD" ? HERO_GP : HERO_VCDC);

export function landingRoute(role: RoleId, regime: Regime): string {
  switch (roleDef(role).scope) {
    case "state": return "/state";
    case "district": return `/district/${pilotDistrict(regime)}`;
    case "block": return `/block/${pilotBlock(regime)}`;
    case "centre": return "/centre";
    default: return role === "secretary" ? "/home?focus=deadlines" : "/home";
  }
}
export const isOfficer = (role: RoleId) => ["commissioner", "ceo_zp", "bdo", "btc_em"].includes(role);
export const seesServiceCentre = (role: RoleId) => ["facilitator", "ceo_zp", "commissioner", "btc_em", "bdo"].includes(role);
