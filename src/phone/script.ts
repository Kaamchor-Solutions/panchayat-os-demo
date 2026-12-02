// S15. Scripted voice assistant for the village head's phone app.
// Simulated: no microphone, speech engine or AI call. Every answer that quotes a score,
// a task or a number of days is computed from the engine for the current GP or VCDC,
// so the voice never disagrees with the screens.
import { CAT, actionById, gpById, details } from "../data";
import { applyActions, compositeOf, gradeOf, pathToNextGrade } from "../engine/pai";
import { daysUntil } from "../lib/format";
import type { GradeCode, Regime } from "../types";

export type PhoneLang = "en" | "as";
export type PhoneTab = "home" | "tasks" | "talk" | "help";

const AS_DIGITS = "০১২৩৪৫৬৭৮৯";
const AS_MONTHS = ["জানুৱাৰী", "ফেব্ৰুৱাৰী", "মাৰ্চ", "এপ্ৰিল", "মে'", "জুন", "জুলাই", "আগষ্ট", "ছেপ্তেম্বৰ", "অক্টোবৰ", "নৱেম্বৰ", "ডিচেম্বৰ"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Numbers in the phone's language (Assamese digits in Assamese). */
export const num = (lang: PhoneLang, n: number | string) => (lang === "as" ? String(n).replace(/\d/g, (d) => AS_DIGITS[+d]) : String(n));
export function longDate(lang: PhoneLang, iso: string) {
  const d = new Date(iso + "T00:00:00");
  return lang === "as" ? `${num(lang, d.getDate())} ${AS_MONTHS[d.getMonth()]}` : `${d.getDate()} ${EN_MONTHS[d.getMonth()]}`;
}

/** Everything the scripted answers quote, computed from the engine. */
export interface VoiceCtx {
  score: number; grade: GradeCode; next: GradeCode | null; projected: number; projectedGrade: GradeCode; reached: boolean;
  left: string[]; days: number; first: string | null; second: string | null;
  sabhaDate: string | null; quorum: number | null; waterDays: number;
}

export function voiceContext(gpId: string, done: string[]): VoiceCtx {
  const lite = gpById.get(gpId)!;
  const ind = done.length ? applyActions(CAT, lite.ind, done) : lite.ind;
  const score = compositeOf(CAT, ind);
  const path = pathToNextGrade(CAT, ind, done);
  const detail = details[gpId];
  const sabha = detail?.deadlines.find((x) => x.id === "sabha");
  return {
    score, grade: gradeOf(score), next: path.reached ? path.toGrade : null,
    projected: path.to, projectedGrade: gradeOf(path.to), reached: path.reached,
    left: path.actions, days: path.totalDays, first: path.actions[0] ?? null, second: path.actions[1] ?? null,
    sabhaDate: sabha && daysUntil(sabha.date) >= 0 ? sabha.date : null,
    quorum: detail ? Math.min(Math.ceil(detail.voters * 0.1), 100) : null,
    waterDays: actionById.get("A-W02")?.effort_days ?? 4,
  };
}

export interface VoiceNode {
  id: string;
  icon: "planner" | "check" | "sabha" | "water" | "leaf" | "people" | "camera" | "money" | "shield" | "route";
  root?: boolean;
  illustrative?: boolean;
  q: (lang: PhoneLang, labels: Labels) => string;
  a: (lang: PhoneLang, c: VoiceCtx, labels: Labels) => string;
  action?: { tab: PhoneTab; key: string };
  follow: string[];
}
/** Regime words already translated by makeT (Gaon Sabha or Village Council meeting). */
export interface Labels { sabha: string; regime: Regime }

const title = (lang: PhoneLang, id: string | null) => {
  if (!id) return "";
  const a = actionById.get(id)!;
  return lang === "as" ? a.title_as : a.title_en;
};
const effort = (id: string | null) => (id ? actionById.get(id)!.effort_days : 0);
const L = (lang: PhoneLang, en: string, as: string) => (lang === "as" ? as : en);

export const VOICE: VoiceNode[] = [
  {
    id: "score", icon: "planner", root: true,
    q: (l) => L(l, "What is our score?", "আমাৰ নম্বৰ কিমান?"),
    a: (l, c) => c.next
      ? L(l, `Your score is ${Math.round(c.score)}, grade ${c.grade}. Finish ${c.left.length} tasks and you reach grade ${c.next}.`,
        `আপোনাৰ নম্বৰ ${num(l, Math.round(c.score))}, গ্ৰেড ${c.grade}। ${num(l, c.left.length)}টা কাম শেষ কৰিলে গ্ৰেড ${c.next} পাব।`)
      : c.left.length
        ? L(l, `Your score is ${Math.round(c.score)}, grade ${c.grade}. Keep finishing tasks to move up.`, `আপোনাৰ নম্বৰ ${num(l, Math.round(c.score))}, গ্ৰেড ${c.grade}। ওপৰলৈ উঠিবলৈ কামবোৰ শেষ কৰি থাকক।`)
        : L(l, `Your score is ${Math.round(c.score)}, grade ${c.grade}. Well done.`, `আপোনাৰ নম্বৰ ${num(l, Math.round(c.score))}, গ্ৰেড ${c.grade}। ভাল কাম কৰিছে।`),
    action: { tab: "tasks", key: "phone.act.tasks" }, follow: ["path", "today"],
  },
  {
    id: "path", icon: "route",
    q: (l) => L(l, "How long to the next grade?", "পৰৱৰ্তী গ্ৰেডলৈ কিমান দিন লাগিব?"),
    a: (l, c) => c.next
      ? L(l, `About ${c.days} days of work. Your score goes from ${Math.round(c.score)} to ${Math.round(c.projected)}, grade ${c.projectedGrade}.`,
        `প্ৰায় ${num(l, c.days)} দিনৰ কাম। নম্বৰ ${num(l, Math.round(c.score))}ৰ পৰা ${num(l, Math.round(c.projected))} হ'ব, গ্ৰেড ${c.projectedGrade}।`)
      : L(l, "Keep finishing the tasks on your list and keep the records up to date.", "তালিকাৰ কামবোৰ শেষ কৰি থাকক আৰু তথ্যবোৰ সদায় আপডেট ৰাখক।"),
    action: { tab: "tasks", key: "phone.act.tasks" }, follow: ["today", "sabha"],
  },
  {
    id: "today", icon: "check", root: true,
    q: (l) => L(l, "What should I do today?", "আজি মই কি কৰিম?"),
    a: (l, c) => c.first
      ? L(l, `Start with this: ${title(l, c.first)}. It takes about ${effort(c.first)} days. When it is done, take a photo and press Done.`,
        `প্ৰথমে এইটো কৰক: ${title(l, c.first)}। প্ৰায় ${num(l, effort(c.first))} দিন লাগিব। শেষ হ'লে ফটো তুলি "হ'ল" টিপক।`)
      : L(l, "All tasks for this grade are done. Rest today.", "এই গ্ৰেডৰ সকলো কাম শেষ। আজি জিৰণি লওক।"),
    action: { tab: "tasks", key: "phone.act.openTask" }, follow: ["photo", "help"],
  },
  {
    id: "photo", icon: "camera",
    q: (l) => L(l, "Why do I need a photo?", "ফটো কিয় লাগে?"),
    a: (l) => L(l, "The photo proves the work is done. The phone saves the place and the time with it. The facilitator checks it, then your score goes up.",
      "ফটোৱে কামটো হোৱাৰ প্ৰমাণ দিয়ে। ফোনে ঠাই আৰু সময়ো সাঁচি ৰাখে। সহায়কে চোৱাৰ পিছত নম্বৰ বাঢ়ে।"),
    action: { tab: "tasks", key: "phone.act.openTask" }, follow: ["today"],
  },
  {
    id: "sabha", icon: "sabha", root: true,
    q: (l, x) => L(l, `When is the next ${x.sabha}?`, `পৰৱৰ্তী ${x.sabha} কেতিয়া?`),
    a: (l, c, x) => c.sabhaDate
      ? L(l, `On ${longDate(l, c.sabhaDate)}, in ${daysUntil(c.sabhaDate)} days. Send the notice today. At least ${c.quorum ?? 100} people must come.`,
        `${longDate(l, c.sabhaDate)} তাৰিখে, ${num(l, daysUntil(c.sabhaDate))} দিনৰ পিছত। আজিয়েই জাননী পঠাওক। অন্ততঃ ${num(l, c.quorum ?? 100)} জন মানুহ আহিব লাগিব।`)
      : L(l, `No ${x.sabha} date is set yet. Ask your facilitator to help you fix one.`, `${x.sabha}ৰ তাৰিখ এতিয়াও ঠিক হোৱা নাই। সহায়কক তাৰিখ ঠিক কৰাত সহায় কৰিবলৈ কওক।`),
    action: { tab: "help", key: "phone.act.notice" }, follow: ["sabhaWhy"],
  },
  {
    id: "sabhaWhy", icon: "people",
    q: (l) => L(l, "Why does the meeting matter?", "সভাখন কিয় দৰকাৰী?"),
    a: (l) => L(l, "At the meeting, villagers check the panchayat's data and agree to it by show of hands. Without it, the score cannot be confirmed.",
      "সভাত গাঁৱৰ মানুহে পঞ্চায়তৰ তথ্য চায় আৰু হাত তুলি সন্মতি দিয়ে। সভা নহ'লে নম্বৰ নিশ্চিত কৰিব নোৱাৰি।"),
    action: { tab: "help", key: "phone.act.notice" }, follow: ["today"],
  },
  {
    id: "water", icon: "water", root: true,
    q: (l) => L(l, "Is our drinking water safe?", "আমাৰ খোৱা পানী নিৰাপদ নে?"),
    a: (l, c) => L(l, `Not every drinking water source was tested this year. Your facilitator brings a test kit; testing all sources takes about ${c.waterDays} days.`,
      `এই বছৰ সকলো খোৱা পানীৰ উৎস পৰীক্ষা কৰা হোৱা নাই। সহায়কে পৰীক্ষাৰ কিট আনিব; সকলো উৎস পৰীক্ষা কৰিবলৈ প্ৰায় ${num(l, c.waterDays)} দিন লাগে।`),
    action: { tab: "tasks", key: "phone.act.tasks" }, follow: ["help"],
  },
  {
    id: "kisan", icon: "leaf", root: true, illustrative: true,
    q: (l) => L(l, "Did farmers get PM-KISAN money?", "খেতিয়কে PM-KISANৰ টকা পালে নে?"),
    a: (l) => L(l, "Farmers whose land record and bank account are checked get the money. Some names in your village still need checking. The facilitator can show you the list.",
      "যিসকল খেতিয়কৰ মাটিৰ পট্টা আৰু বেংক একাউণ্ট পৰীক্ষা হৈছে, তেওঁলোকে টকা পায়। আপোনাৰ গাঁৱৰ কিছুমান নাম এতিয়াও পৰীক্ষা কৰিব লাগে। সহায়কে তালিকাখন দেখুৱাব পাৰে।"),
    action: { tab: "help", key: "phone.act.call" }, follow: ["crop"],
  },
  {
    id: "crop", icon: "shield", illustrative: true,
    q: (l) => L(l, "How do farmers insure their crop?", "খেতিয়কে শস্যৰ বীমা কেনেকৈ কৰিব?"),
    a: (l) => L(l, "Sign up for crop insurance before sowing. Take the land paper and the bank passbook to the Common Service Centre.",
      "বীজ সিঁচাৰ আগতে শস্য বীমাত নাম লিখাওক। মাটিৰ কাগজ আৰু বেংকৰ পাছবুক লৈ কমন চাৰ্ভিচ চেণ্টাৰলৈ যাওক।"),
    action: { tab: "help", key: "phone.act.call" }, follow: ["help"],
  },
  {
    id: "help", icon: "people", root: true,
    q: (l) => L(l, "How do I get help?", "মই সহায় কেনেকৈ পাম?"),
    a: (l) => L(l, "Open Help and press Call. Your block facilitator will call you back the same day.",
      "\"সহায়\" খুলি \"ফোন কৰক\" টিপক। আপোনাৰ খণ্ড সহায়কে সেইদিনাই আপোনালৈ ফোন কৰিব।"),
    action: { tab: "help", key: "phone.act.call" }, follow: ["sabha"],
  },
];
export const voiceById = new Map(VOICE.map((n) => [n.id, n]));
export const VOICE_ROOTS = VOICE.filter((n) => n.root);
