// Indicator catalogue and action library extensions used to generate the seed data in src/data.
// Official indicator names come from the public PAI 2.0 model; all others are
// illustrative and carry official: false.

import type { Action, Indicator } from "../src/types";

const I = (
  id: string, themeId: number, en: string, official: boolean, sourceId: string,
  module: string, raw: Indicator["raw"], extra: Partial<Indicator> = {},
): Indicator => ({ id, themeId, en, official, sourceId, module, raw, ...extra });

export const INDICATORS: Indicator[] = [
  // 1 Poverty Free and Enhanced Livelihoods
  I("T1-irrigated-land", 1, "Percentage of irrigated land in the GP", true, "antyodaya", "/plan", "pct", { unit: "of farm land irrigated" }),
  I("T1-shg-membership", 1, "Share of households with a member in a self-help group", false, "nrlm", "/plan", "pct", { unit: "of households" }),
  I("T1-livelihood-training", 1, "Youth trained in a livelihood skill this year", false, "nrlm", "/plan", "pct", { unit: "of target" }),
  I("T1-pmay-houses", 1, "Sanctioned rural houses completed", false, "pmayg", "/assets", "pct", { unit: "of sanctioned houses" }),
  I("T1-farm-advisory", 1, "Farmers covered by field observation and pest advisories", false, "field_baseline", "/environment", "pct", { unit: "of farm households" }),
  // 2 Healthy
  I("T2-institutional-deliveries", 2, "Institutional deliveries share", false, "hmis", "/plan", "pct", { unit: "of births" }),
  I("T2-full-immunisation", 2, "Children fully immunised by age one", false, "hmis", "/plan", "pct", { unit: "of children" }),
  I("T2-hwc-functional", 2, "Health sub-centre functional with power and water", false, "antyodaya", "/assets", "yesno"),
  I("T2-vhsnc-meetings", 2, "Village Health, Sanitation and Nutrition Committee meetings held", false, "gp_records", "/sabha", "count", { total: 12, unit: "monthly meetings" }),
  I("T2-ayushman-cards", 2, "Eligible people with an Ayushman Bharat card", false, "hmis", "/plan", "pct", { unit: "of eligible people" }),
  // 3 Child Friendly
  I("T3-birth-registration", 3, "Percentage of children whose birth has been registered", true, "crs", "/sabha", "pct", { unit: "of births" }),
  I("T3-anganwadi-facilities", 3, "Anganwadi centres with drinking water and toilets", false, "icds", "/assets", "count", { total: 9, unit: "centres" }),
  I("T3-school-enrolment", 3, "Children aged 6 to 14 enrolled in school", false, "antyodaya", "/plan", "pct", { unit: "of children" }),
  I("T3-child-sabha", 3, "Bal Sabha (children's meeting) held this year", false, "gp_records", "/sabha", "yesno"),
  I("T3-malnutrition-tracking", 3, "Children under five weighed every month", false, "icds", "/plan", "pct", { unit: "of children" }),
  // 4 Water Sufficient
  I("T4-water-budgeting", 4, "Whether the Panchayat does water budgeting", true, "gp_records", "/environment", "yesno"),
  I("T4-ftk-testing", 4, "Drinking water quality tested by Field Testing Kit (FTK)", true, "jjm", "/environment", "count", { total: 11, unit: "sources tested" }),
  I("T4-water-maintenance", 4, "Maintenance of drinking water by the GP", true, "gp_records", "/assets", "pct", { unit: "of water assets maintained" }),
  I("T4-tap-coverage", 4, "Households with a functional tap connection", false, "jjm", "/environment", "pct", { unit: "of households" }),
  // 5 Clean and Green
  I("T5-odf-plus", 5, "Whether the GP has been declared ODF Plus", true, "sbmg", "/environment", "yesno"),
  I("T5-waste-collection", 5, "Households covered by door-to-door waste collection", false, "sbmg", "/plan", "pct", { unit: "of households" }),
  I("T5-plantation", 5, "Saplings planted and surviving against target", false, "gp_records", "/environment", "pct", { unit: "of target" }),
  I("T5-greywater", 5, "Households with greywater management", false, "sbmg", "/plan", "pct", { unit: "of households" }),
  I("T5-pbr", 5, "People's Biodiversity Register prepared and current", false, "field_baseline", "/environment", "yesno"),
  // 6 Self-Sufficient Infrastructure
  I("T6-public-buildings", 6, "Public buildings (schools, anganwadis, GP office) with required facilities", true, "antyodaya", "/assets", "pct", { unit: "of public buildings" }),
  I("T6-road-connectivity", 6, "All-weather road connectivity to all habitations", false, "pmgsy", "/assets", "pct", { unit: "of habitations" }),
  I("T6-streetlights", 6, "Working streetlights against installed", false, "gp_records", "/assets", "pct", { unit: "working" }),
  I("T6-gp-office-internet", 6, "GP office with working internet", false, "antyodaya", "/centre", "yesno"),
  I("T6-community-assets", 6, "Community assets with a maintenance plan", false, "gp_records", "/assets", "pct", { unit: "of assets" }),
  // 7 Socially Just and Socially Secured
  I("T7-state-pensions", 7, "Pensions under any state-specific scheme in the GP", true, "nsap", "/plan", "pct", { unit: "of eligible people" }),
  I("T7-disability-benefits", 7, "Persons with disability receiving benefits", false, "nsap", "/plan", "pct", { unit: "of eligible people" }),
  I("T7-ration-coverage", 7, "Eligible households with a ration card", false, "nfsa", "/plan", "pct", { unit: "of eligible households" }),
  I("T7-scheme-coverage", 7, "SC and ST households covered by entitled schemes", false, "antyodaya", "/plan", "pct", { unit: "of households" }),
  I("T7-social-audit", 7, "Social audit of works held this year", false, "nrega_history", "/sabha", "yesno"),
  // 8 Good Governance
  I("T8-sabha-quorum", 8, "Gaon Sabhas held with quorum in the year", false, "nirnay", "/sabha", "sabha", { total: 4, unit: "Gaon Sabhas with quorum" }),
  I("T8-osr-per-household", 8, "Own-source revenue per household", false, "egramswaraj", "/revenue", "inr", { unit: "per household" }),
  I("T8-accounts-published", 8, "Provisional and audited accounts published", false, "egramswaraj", "/books", "pct", { unit: "of required statements" }),
  I("T8-pai-validated", 8, "PAI data validated by the Gaon Sabha", false, "pai", "/sabha", "yesno"),
  I("T8-plan-uploaded", 8, "Development plan (GPDP) uploaded on time", false, "egramswaraj", "/plan", "yesno"),
  // 9 Women Friendly
  I("T9-women-attendance", 9, "Women's attendance share at Gaon Sabhas", false, "nirnay", "/sabha", "pct", { unit: "of attendees" }),
  I("T9-women-shg-enterprises", 9, "Women-led SHG enterprises supported", false, "nrlm", "/plan", "count", { total: 6, unit: "enterprises" }),
  I("T9-mahila-sabha", 9, "Mahila Sabha held before each Gaon Sabha", false, "gp_records", "/sabha", "yesno"),
  I("T9-women-safety", 9, "Women's safety committee formed and meeting", false, "gp_records", "/sabha", "yesno"),
];

/** Sources that feed indicators but are not in the integration registry. */
export const EXTRA_SOURCE_NAMES: Record<string, string> = {
  nrlm: "DAY-NRLM", pmayg: "PMAY-G", hmis: "Health MIS", crs: "Civil Registration System",
  icds: "Poshan Tracker (ICDS)", pmgsy: "PMGSY", nsap: "NSAP and state pensions",
  nfsa: "NFSA ration data", gp_records: "GP records",
};

/**
 * Tuned copies of the seed actions.
 * The hero GP path must reach grade B with the five narrated actions; see
 * docs/solutions for the reasoning. Keys are action ids, values the new delta.
 */
export const DELTA_OVERRIDES: Record<string, number> = {
  "A-W01": 80, "A-W02": 60, "A-G01": 45, "A-G04": 70, "A-G02": 50,
};

const A = (
  id: string, theme_id: number, indicator_ids: string[], delta_indicator: number, effort_days: number,
  cost_inr: number, owner_role: string, evidence: Action["evidence"], title_en: string, title_as: string,
  prerequisites: string[] = [], grant_link: Action["grant_link"] = "none",
): Action => ({ id, title_en, title_as, theme_id, indicator_ids, delta_indicator, effort_days, cost_inr, owner_role, evidence, prerequisites, grant_link });

// Rule kept by every extra action: delta / effort_days <= 12.5, so none of them
// outranks the narrated hero path in the greedy search. tests/engine.test.ts checks it.
export const EXTRA_ACTIONS: Action[] = [
  A("A-P01", 1, ["T1-shg-membership"], 20, 4, 2000, "facilitator", "data_entry", "Link self-help group members to a bank credit camp", "স্বসহায়ক গোটৰ সদস্যসকলক বেংক ঋণ শিবিৰৰ সৈতে সংযোগ কৰক"),
  A("A-P02", 1, ["T1-irrigated-land"], 15, 6, 0, "secretary", "document", "Map irrigation sources and plan minor irrigation works", "জলসিঞ্চনৰ উৎস চিহ্নিত কৰি সৰু জলসিঞ্চন কামৰ পৰিকল্পনা কৰক", [], "basic_untied"),
  A("A-P03", 1, ["T1-livelihood-training"], 25, 3, 5000, "facilitator", "photo", "Run a livelihood skills session with NRLM", "NRLMৰ সৈতে জীৱিকা দক্ষতা প্ৰশিক্ষণ চলাওক", [], "basic_untied"),
  A("A-P04", 1, ["T1-pmay-houses"], 15, 4, 0, "facilitator", "photo", "Verify completed rural houses with geo-tagged photos", "জিঅ'-টেগ কৰা ফটোৰে সম্পূৰ্ণ হোৱা গৃহ পৰীক্ষা কৰক"),
  A("A-P05", 1, ["T1-farm-advisory"], 30, 5, 3000, "facilitator", "data_entry", "Start farmer field observation (AESA) logs in two villages", "দুখন গাঁৱত খেতিয়কৰ পথাৰ পৰ্যবেক্ষণ (AESA) আৰম্ভ কৰক"),
  A("A-H01", 2, ["T2-vhsnc-meetings"], 24, 2, 500, "president", "resolution", "Hold a Village Health, Sanitation and Nutrition Committee meeting", "গাঁও স্বাস্থ্য, অনাময় আৰু পুষ্টি সমিতিৰ সভা আয়োজন কৰক"),
  A("A-H02", 2, ["T2-ayushman-cards"], 30, 3, 2000, "facilitator", "data_entry", "Ayushman Bharat card enrolment camp", "আয়ুষ্মান ভাৰত কাৰ্ড নামভৰ্তি শিবিৰ"),
  A("A-H03", 2, ["T2-institutional-deliveries"], 20, 5, 0, "facilitator", "data_entry", "Track pregnancies with ASHA workers for institutional delivery", "অনুষ্ঠানিক প্ৰসৱৰ বাবে আশা কৰ্মীৰ সৈতে গৰ্ভৱতীৰ তথ্য ৰাখক"),
  A("A-H04", 2, ["T2-full-immunisation"], 24, 2, 1000, "facilitator", "data_entry", "Immunisation catch-up day with the ANM", "ANMৰ সৈতে টীকাকৰণ পূৰণ দিৱস"),
  A("A-H05", 2, ["T2-hwc-functional"], 30, 8, 25000, "secretary", "photo", "Fix power and water at the health sub-centre", "স্বাস্থ্য উপকেন্দ্ৰত বিদ্যুৎ আৰু পানী মেৰামতি কৰক", [], "basic_untied"),
  A("A-K02", 3, ["T3-anganwadi-facilities"], 30, 10, 60000, "secretary", "photo", "Add drinking water and toilets at anganwadi centres", "অংগনবাড়ী কেন্দ্ৰত খোৱা পানী আৰু শৌচালয় যোগ কৰক", [], "basic_tied"),
  A("A-K03", 3, ["T3-child-sabha"], 24, 2, 1000, "president", "resolution", "Hold a Bal Sabha (children's meeting)", "বাল সভা (শিশুৰ সভা) আয়োজন কৰক"),
  A("A-K04", 3, ["T3-school-enrolment"], 20, 4, 0, "facilitator", "data_entry", "Door-to-door school enrolment drive", "ঘৰে ঘৰে বিদ্যালয় নামভৰ্তি অভিযান"),
  A("A-K05", 3, ["T3-malnutrition-tracking"], 24, 3, 0, "facilitator", "data_entry", "Monthly growth monitoring at anganwadi centres", "অংগনবাড়ীত মাহেকীয়া বৃদ্ধি নিৰীক্ষণ"),
  A("A-W04", 4, ["T4-tap-coverage"], 25, 6, 30000, "secretary", "photo", "Repair non-functional tap connections", "অকামিলা টেপ সংযোগ মেৰামতি কৰক", [], "basic_tied"),
  A("A-W05", 4, ["T4-ftk-testing"], 20, 3, 1000, "facilitator", "photo", "Train women of the water committee to use field test kits", "পানী সমিতিৰ মহিলাসকলক ফিল্ড টেষ্ট কিট ব্যৱহাৰৰ প্ৰশিক্ষণ দিয়ক", [], "basic_tied"),
  A("A-W06", 4, ["T4-water-maintenance"], 20, 8, 20000, "secretary", "photo", "Build recharge pits near drinking water sources", "খোৱা পানীৰ উৎসৰ ওচৰত ৰিচাৰ্জ গাঁত নিৰ্মাণ কৰক", [], "basic_tied"),
  A("A-C03", 5, ["T5-plantation"], 30, 5, 8000, "president", "photo", "Plantation drive on GP land", "পঞ্চায়তৰ মাটিত বৃক্ষৰোপণ অভিযান", [], "basic_untied"),
  A("A-C04", 5, ["T5-greywater"], 30, 8, 30000, "secretary", "photo", "Build soak pits for greywater in two villages", "দুখন গাঁৱত ব্যৱহৃত পানীৰ বাবে শোষণ গাঁত নিৰ্মাণ কৰক", [], "basic_tied"),
  A("A-C05", 5, ["T5-pbr"], 50, 15, 10000, "facilitator", "document", "Prepare or update the People's Biodiversity Register", "জনসাধাৰণৰ জৈৱবৈচিত্ৰ্য পঞ্জী প্ৰস্তুত বা উন্নীত কৰক"),
  A("A-C06", 5, ["T5-waste-collection"], 10, 1, 0, "president", "resolution", "Pass a single-use plastic ban at the Gaon Sabha", "গাঁও সভাত একবাৰ ব্যৱহাৰ্য প্লাষ্টিক নিষেধ প্ৰস্তাৱ গ্ৰহণ কৰক", ["A-G01"]),
  A("A-I02", 6, ["T6-road-connectivity"], 10, 4, 0, "secretary", "document", "Survey all-weather road gaps and propose works", "সকলো বতৰৰ পথৰ অভাৱ সমীক্ষা কৰি কামৰ প্ৰস্তাৱ দিয়ক", [], "basic_untied"),
  A("A-I03", 6, ["T6-streetlights"], 30, 5, 25000, "secretary", "photo", "Repair streetlights", "পথৰ লাইট মেৰামতি কৰক", [], "basic_untied"),
  A("A-I04", 6, ["T6-gp-office-internet"], 40, 5, 15000, "facilitator", "photo", "Set up internet at the GP office", "পঞ্চায়ত কাৰ্যালয়ত ইণ্টাৰনেট সংযোগ কৰক", [], "basic_untied"),
  A("A-I05", 6, ["T6-community-assets"], 20, 3, 0, "secretary", "document", "Maintenance plan for the community hall and market shed", "সামূহিক ভৱন আৰু বজাৰ চালিৰ ৰক্ষণাবেক্ষণ পৰিকল্পনা"),
  A("A-S02", 7, ["T7-disability-benefits"], 25, 3, 2000, "facilitator", "data_entry", "Disability certificate camp with the health department", "স্বাস্থ্য বিভাগৰ সৈতে বিকলাংগ প্ৰমাণপত্ৰ শিবিৰ"),
  A("A-S03", 7, ["T7-ration-coverage"], 20, 4, 0, "facilitator", "data_entry", "Check and correct ration card coverage", "ৰেচন কাৰ্ডৰ আওতা পৰীক্ষা আৰু শুদ্ধ কৰক"),
  A("A-S04", 7, ["T7-scheme-coverage"], 20, 5, 1000, "facilitator", "data_entry", "Scheme saturation drive for SC and ST households", "অনুসূচিত জাতি আৰু জনজাতিৰ ঘৰৰ বাবে আঁচনি পূৰ্ণতা অভিযান"),
  A("A-S05", 7, ["T7-social-audit"], 30, 4, 2000, "president", "resolution", "Hold the social audit of works", "কামৰ সামাজিক পৰীক্ষণ আয়োজন কৰক", ["A-G01"]),
  A("A-G05", 8, ["T8-plan-uploaded"], 50, 5, 0, "secretary", "data_entry", "Upload the development plan (GPDP) on eGramSwaraj", "eGramSwarajত উন্নয়ন পৰিকল্পনা (GPDP) আপলোড কৰক"),
  A("A-G06", 8, ["T8-accounts-published"], 25, 6, 0, "secretary", "document", "Reply to open audit objections from AuditOnline", "AuditOnlineৰ মুকলি আপত্তিৰ উত্তৰ দিয়ক", ["A-G02"]),
  A("A-G07", 8, ["T8-osr-per-household"], 20, 4, 0, "president", "resolution", "Frame tax bye-laws and pass them at the Gaon Sabha", "কৰ উপবিধি প্ৰস্তুত কৰি গাঁও সভাত গ্ৰহণ কৰক", ["A-G01"], "performance"),
  A("A-G08", 8, ["T8-osr-per-household"], 15, 3, 0, "secretary", "document", "Renew hat, ghat and fishery leases on time", "হাট, ঘাট আৰু মীনমহালৰ লিজ সময়মতে নবীকৰণ কৰক", [], "performance"),
  A("A-G09", 8, ["T8-accounts-published"], 30, 4, 0, "secretary", "data_entry", "Publish audited accounts", "পৰীক্ষিত হিচাপ প্ৰকাশ কৰক", ["A-G02"]),
  A("A-M01", 9, ["T9-mahila-sabha"], 24, 2, 500, "president", "resolution", "Hold a Mahila Sabha before the Gaon Sabha", "গাঁও সভাৰ আগতে মহিলা সভা আয়োজন কৰক"),
  A("A-M02", 9, ["T9-women-shg-enterprises"], 25, 8, 50000, "facilitator", "document", "Support two women-led SHG enterprises with seed capital", "দুটা মহিলা-নেতৃত্বৰ স্বসহায়ক গোটৰ উদ্যোগক মূলধন সাহায্য"),
  A("A-M03", 9, ["T9-women-safety"], 24, 2, 0, "president", "resolution", "Form a women's safety committee", "মহিলা সুৰক্ষা সমিতি গঠন কৰক"),
  A("A-M04", 9, ["T9-women-attendance"], 20, 2, 500, "facilitator", "photo", "Invite women door to door before the Gaon Sabha", "গাঁও সভাৰ আগতে ঘৰে ঘৰে মহিলাসকলক নিমন্ত্ৰণ কৰক"),
];
