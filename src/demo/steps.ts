// The 10-minute guided demo. Each step sets role,
// regime and state, then opens the right screen with the right panel in focus.
import type { Regime, RoleId } from "../types";
import { HERO_GP, HERO_VCDC } from "../config";

export interface DemoStep {
  n: number; time: string; screen: string; say: string; show: string;
  regime: Regime; role: RoleId; gp?: string; route: string;
  plannerSel?: string[]; sabhaAutofill?: boolean; ask?: string | null;
}

export const DEMO_STEPS: DemoStep[] = [
  { n: 1, time: "0:00", screen: "State Command Centre", regime: "PRD", role: "commissioner", route: "/state?panel=grades",
    say: "In PAI 2.0, 25 of Assam's 2,192 Gaon Panchayats reached grade A. 958 are in grade C or D.", show: "Real grade totals; stacked bar" },
  { n: 2, time: "0:45", screen: "Data freshness strip", regime: "PRD", role: "commissioner", route: "/state?panel=freshness",
    say: "This is why. For most panchayats, the data the index needs is old or missing.", show: "Sources with stale share" },
  { n: 3, time: "1:30", screen: "District tile map, then Nagaon", regime: "PRD", role: "ceo_zp", route: "/district/nagaon?panel=table",
    say: "Take one pilot district.", show: "Tile highlight, district view" },
  { n: 4, time: "2:00", screen: "Fastest to move", regime: "PRD", role: "ceo_zp", route: "/district/nagaon?view=fastest&panel=fastest",
    say: "These GPs can reach grade B with a handful of actions each.", show: "Ranked list" },
  { n: 5, time: "2:30", screen: "GP Home: NGN-GP-07", regime: "PRD", role: "president", gp: HERO_GP, route: "/home?focus=score",
    say: "This is what the President sees on a phone. Score 52, grade C.", show: "Score ring, theme bars" },
  { n: 6, time: "3:15", screen: "This week's actions", regime: "PRD", role: "president", gp: HERO_GP, route: "/home?focus=week",
    say: "The system ranks what to do by points gained per day of work.", show: "4 action cards with Δ" },
  { n: 7, time: "4:00", screen: "PAI Planner: Water Sufficient", regime: "PRD", role: "president", gp: HERO_GP, route: "/planner?theme=4&panel=indicators",
    plannerSel: ["A-W01", "A-W02"],
    say: "No water budgeting, water not tested. Two actions.", show: "Indicator table; tick 2 actions; theme jumps" },
  { n: 8, time: "4:45", screen: "Path to next grade", regime: "PRD", role: "president", gp: HERO_GP, route: "/planner?theme=4&path=next-grade&panel=path",
    say: "Five actions, about two weeks of work, and this GP is grade B.", show: "52 to 60 or more, chip turns B" },
  { n: 9, time: "5:30", screen: "Gaon Sabha Kit", regime: "PRD", role: "president", gp: HERO_GP, route: "/sabha?panel=attendance", sabhaAutofill: true,
    say: "The index requires Gaon Sabha validation. We record it: notice in Assamese, attendance, quorum, show of hands, minutes, a tamper-evident hash.",
    show: "Quorum check passes; anchored badge; PAI validated" },
  { n: 10, time: "6:30", screen: "Revenue Register", regime: "PRD", role: "secretary", gp: HERO_GP, route: "/revenue?panel=gauge",
    say: "Own revenue is ₹640 per household; the performance grant needs ₹1,200. Here is the collection plan.", show: "Gauge; drive planner" },
  { n: 11, time: "7:15", screen: "Books Desk", regime: "PRD", role: "secretary", gp: HERO_GP, route: "/books?panel=conditions",
    say: "Basic grant conditions, one checklist.", show: "Met and not-met rows" },
  { n: 12, time: "7:45", screen: "Regime toggle to BTR: KJR-VC-03", regime: "BTR", role: "vcdc_chair", gp: HERO_VCDC, route: "/sabha?consent=1&panel=consent",
    say: "Same tool for Bodoland's VCDCs, with community consent recorded before any project.", show: "Labels change; consent panel" },
  { n: 13, time: "8:30", screen: "Service Centre console", regime: "PRD", role: "facilitator", gp: HERO_GP, route: "/centre?panel=route",
    say: "One centre per district runs the field work, as the District Panchayat Resource Centre.", show: "Visit route; tickets" },
  { n: 14, time: "9:00", screen: "Back to State, projection", regime: "PRD", role: "commissioner", route: "/state?panel=projection",
    say: "With one facilitator per block, this is the illustrative 12-month movement.", show: "Projected bar: C to B in the hundreds" },
  { n: 15, time: "9:30", screen: "Ask", regime: "PRD", role: "ceo_zp", route: "/district/nagaon?view=fastest", ask: "Which 20 GPs in Nagaon can reach grade B fastest?",
    say: "And anyone can ask in plain Assamese.", show: "Simulated answer with link" },
  { n: 16, time: "9:50", screen: "Data Sources hub", regime: "PRD", role: "commissioner", route: "/sources?panel=tiles", ask: null,
    say: "It sits on top of eGramSwaraj, PAI, NIRNAY and SabhaSaar. It replaces none of them.", show: "Integration tiles" },
];
