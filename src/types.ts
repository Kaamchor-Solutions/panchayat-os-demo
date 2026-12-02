// Entity types from the data model, plus the compact "lite" record
// every GP and VCDC gets so the projection engine can run state-wide.

export type Regime = "PRD" | "BTR";
export type GradeCode = "A+" | "A" | "B" | "C" | "D";
export type Lang = "en" | "as" | "brx";
export type RoleId =
  | "commissioner" | "ceo_zp" | "bdo" | "president" | "secretary"
  | "facilitator" | "btc_em" | "vcdc_chair";

export interface Theme { id: number; key: string; en: string; as: string; short: string }

export type RawKind = "pct" | "yesno" | "count" | "inr" | "sabha";
export interface Indicator {
  id: string; themeId: number; en: string; as?: string; official: boolean;
  sourceId: string; module: string; raw: RawKind; unit?: string; total?: number;
}

export type Evidence = "photo" | "document" | "resolution" | "data_entry";
export type GrantLink = "basic_tied" | "basic_untied" | "performance" | "none";
export interface Action {
  id: string; title_en: string; title_as: string; theme_id: number; indicator_ids: string[];
  delta_indicator: number; effort_days: number; cost_inr: number; owner_role: string;
  evidence: Evidence; prerequisites: string[]; grant_link: GrantLink;
}

export interface District {
  id: string; name: string; code: string; regime: Regime; isPilot: boolean;
  tile: { row: number; col: number }; gpCount: number; outOfScope?: boolean;
}
export interface Block { id: string; districtId: string; name: string; facilitatorId: string; isPilot: boolean }

/** Compact record for every GP/VCDC. `ind` is aligned with the indicator catalogue order. */
export interface PanchayatLite {
  id: string; name: string; regime: Regime; districtId: string; blockId: string;
  base: number; ind: number[];
}

export interface Deadline { id: string; label: string; date: string; module: string }
export interface Lease { type: "hat" | "ghat" | "fishery" | "other"; name: string; annualValue: number; gpShare: 0.4; dueDate: string }
export interface Resolution { id: string; title: string; for: number; against: number; abstain: number; status: "passed" | "failed"; actionIds: string[] }
export interface Sabha {
  id: string; date: string; venue: string; attendance: { men: number; women: number; other: number };
  quorumMet: boolean; resolutions: Resolution[]; minutesText: string; consentRecord?: boolean;
}
export interface Asset {
  id: string; type: string; name: string; condition: 1 | 2 | 3 | 4 | 5; lastMaintained: string;
  lat: number; lng: number; themeId: number;
}
export interface Work { id: string; name: string; stage: "Sanctioned" | "Started" | "Half done" | "Nearly done" | "Completed"; budget: number; spent: number; themeId: number }
export interface WaterTest { source: string; result: "pass" | "fail" | "untested"; date: string | null }
export interface EnvRecord {
  waterTests: WaterTest[]; floodSeasonsAffected: number; floodVillages: number[];
  aesaLogs: number; pestAlerts: { pest: string; crop: string; date: string; level: "watch" | "act" }[];
  pbrStatus: "none" | "outdated" | "current";
}
export interface Ledger { month: string; receipts: number; payments: number }
export interface AuditObjection { id: string; para: string; amount: number; status: "open" | "replied" | "settled"; raised: string }
export interface Ticket { id: string; kind: "Data entry help" | "Device repair" | "Training" | "Grievance"; opened: string; status: "open" | "in progress" | "closed" }

export interface PanchayatDetail {
  id: string; lgdCode: string | null; households: number; voters: number; villages: number;
  facilitatorId: string; officeLat: number; officeLng: number;
  planUploadedOn: string | null;
  deadlines: Deadline[];
  osr: {
    perHousehold: number; lastYearPerHousehold: number; growthPct: number;
    propertiesAssessed: number; propertiesTotal: number; tradeLicences: number; tradeLicencesTotal: number;
    demand: number; collection: number; leases: Lease[];
  };
  sabhas: Sabha[]; assets: Asset[]; works: Work[]; env: EnvRecord;
  dataFreshness: Record<string, string | null>;
  ledger: Ledger[]; audit: AuditObjection[]; monthClose: { item: string; done: boolean }[];
  tickets: Ticket[]; devices: { phone: boolean; tablet: boolean; wifi: "none" | "hotspot" | "fibre" };
  lastVisit: string; consentPending?: string;
  checks: { indicatorId: string; sourceA: string; valueA: string; sourceB: string; valueB: string; advice: string }[];
  expectedGrant: number;
}

export interface Facilitator { id: string; districtId: string; blockId: string; name: string; gpIds: string[]; visitsThisMonth: number; trainingsHeld: number }

export interface DataSource {
  id: string; name: string; owner: string; access: "api" | "public_report" | "manual" | "planned";
  granularity: string; licence: string; feeds: string[]; url: string;
}

export interface DistrictFreshness { districtId: string; fresh: Record<string, number> }

export interface QA {
  id: string; roles: string[]; q_en?: string; q_as?: string; a_en?: string; a_as?: string;
  route: string; sources: string[]; screen: string;
}

export interface Meta { today: string; seed: number; generatedAt: string }
