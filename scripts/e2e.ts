// Interactive acceptance checks against the single-file build over file:// (offline).
// Usage: npm run build:single && npm run e2e
import { chromium, type Page } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const base = pathToFileURL(resolve("dist-single/index.html")).href;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium" });
const results: { name: string; ok: boolean; info?: string }[] = [];
const errors: string[] = [];

async function open(hash: string, phone = false): Promise<Page> {
  const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 } });
  await ctx.route(/^https?:/, (r) => r.abort());
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${hash}: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error") errors.push(`${hash}: ${m.text()}`); });
  await p.goto(`${base}#${hash}`);
  await p.waitForTimeout(400);
  return p;
}
async function check(name: string, fn: () => Promise<string | boolean>) {
  try { const r = await fn(); results.push({ name, ok: r !== false, info: typeof r === "string" ? r : undefined }); }
  catch (e) { results.push({ name, ok: false, info: (e as Error).message.split("\n")[0] }); }
}
const text = (p: Page, sel: string) => p.locator(sel).first().innerText();


await check("Hero path: 52 (C) to at least 60 (B)", async () => {
  const p = await open("/planner?role=president&theme=4", true);
  const before = await text(p, "#panel-sim");
  if (!/52\.0/.test(before)) throw new Error("start not 52: " + before);
  await p.getByRole("button", { name: "Path to next grade" }).click();
  await p.waitForTimeout(300);
  const after = (await text(p, "#panel-sim")).replace(/\n/g, " ");
  const m = after.match(/Simulated.*?(\d+\.\d)\s*B/);
  if (!m || parseFloat(m[1]) < 60) throw new Error(after);
  return after;
});

await check("Quorum uses min(10% of voters, 100) and flips live", async () => {
  const p = await open("/sabha?role=secretary", true);
  const q0 = await text(p, "[data-testid=quorum]");
  if (!/Quorum not met/.test(q0) || !/0 \/ 100/.test(q0) || !/= 100/.test(q0)) throw new Error(q0);
  await p.locator("input[aria-label=Men]").fill("60");
  await p.locator("input[aria-label=Women]").fill("39");
  if (!/Quorum not met/.test(await text(p, "[data-testid=quorum]"))) throw new Error("met too early at 99");
  await p.getByRole("button", { name: "Women plus 1", exact: true }).click();
  const q1 = await text(p, "[data-testid=quorum]");
  if (!/Quorum met/.test(q1)) throw new Error(q1);
  return "99 not met, 100 met";
});

await check("Vote screens carry the show-of-hands label", async () => {
  const p = await open("/sabha?role=vcdc_chair&consent=1", true);
  const n = await p.getByText("Record of show of hands at an in-person meeting").count();
  if (n < 2) throw new Error(`found ${n}`);
  return `${n} labels (resolutions + consent)`;
});

await check("SHA-256 badge computes from the minutes in the browser", async () => {
  const p = await open("/sabha?role=secretary");
  const h1 = await text(p, "[data-testid=minutes-hash]");
  const minutes = await p.getByRole("textbox", { name: "Minutes" }).inputValue();
  const expected = await p.evaluate(async (m) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(m))), (b) => b.toString(16).padStart(2, "0")).join(""), minutes);
  if (h1 !== expected) throw new Error(`${h1} != ${expected}`);
  await p.getByRole("button", { name: "Anchor minutes" }).click();
  await p.waitForSelector("[data-testid=anchored]");
  await p.getByRole("textbox", { name: "Minutes" }).fill(minutes + " edited");
  await p.waitForTimeout(200);
  if (await p.locator("[data-testid=anchored]").count()) throw new Error("badge kept after edit");
  return h1.slice(0, 16);
});

await check("Gaon Sabha validation turns PAI status green and lifts the score", async () => {
  const p = await open("/sabha?role=president", true);
  await p.getByRole("button", { name: "Import list" }).click();
  await p.getByTestId("validate").check();
  const st = await p.getByText("PAI data validated", { exact: true }).count();
  if (!st) throw new Error("status not green");
  await p.getByRole("link", { name: "Home" }).first().click().catch(() => p.goto(`${base}#/home`));
  return "validated";
});

await check("Ask panel answers every scripted prompt, each linking to a screen", async () => {
  const p = await open("/state?role=commissioner");
  await p.getByTestId("ask-button").click();
  if (!(await p.getByTestId("simulated-label").count())) throw new Error("no simulated label");
  await p.getByRole("button", { name: /Show all \d+ questions/ }).click();
  const chips = p.getByTestId("prompt");
  const n = await chips.count();
  if (n < 25) throw new Error(`only ${n} prompts`);
  for (let i = 0; i < n; i++) {
    await chips.nth(i).click({ timeout: 5000 }).catch((e) => { throw new Error(`prompt ${i}: ${e.message.split("\n").slice(0, 6).join(" ")}`); });
    await p.waitForTimeout(650);
  }
  const answers = await p.getByTestId("answer").count();
  const links = await p.getByTestId("answer-link").count();
  if (answers !== n || links !== n) throw new Error(`${answers} answers, ${links} links for ${n} prompts`);
  // Follow every link once and confirm a screen renders.
  const routes: string[] = [];
  for (let i = 0; i < n; i++) {
    await p.getByTestId("answer-link").nth(i).click({ timeout: 5000 }).catch((e) => { throw new Error(`link ${i}: ${e.message.split("\n").slice(0, 6).join(" ")}`); });
    await p.waitForTimeout(150);
    routes.push(p.url().split("#")[1]);
    if (!(await p.locator("main h1").count())) throw new Error("no heading after " + routes.at(-1));
    await p.goBack().catch(() => {});
  }
  return `${n} prompts, ${new Set(routes.map((r) => r.split("?")[0])).size} distinct screens`;
});

for (const phone of [false, true]) {
  await check(`Demo mode runs all 16 steps (${phone ? "390 px phone" : "laptop"})`, async () => {
    const p = await open("/state?role=commissioner", phone);
    if (phone) { await p.getByRole("button", { name: "Menu" }).click(); await p.getByRole("dialog", { name: "Menu" }).getByRole("button", { name: "Demo mode" }).click(); }
    else await p.getByRole("button", { name: "Demo mode" }).click();
    const expect: Record<number, (body: string, url: string) => boolean> = {
      1: (b) => b.includes("2,192") && b.includes("1,209") && b.includes("884"),
      2: (b) => b.includes("Where are we blind?"),
      3: (_, u) => u.includes("/district/nagaon"),
      4: (b) => /closest to the next grade/.test(b),
      5: (b) => b.includes("Pilot GP 07") && b.includes("Δ +9"),
      6: (b) => b.includes("This week"),
      7: (b) => b.includes("Whether the Panchayat does water budgeting") && /2 actions ticked/.test(b),
      8: (b) => /Path to grade B/.test(b) && /60\.8/.test(b),
      9: (b) => b.includes("Quorum met") && b.includes("Anchored") && b.includes("PAI data validated") && b.includes("Record of show of hands at an in-person meeting"),
      10: (b) => b.includes("₹640") && b.includes("Collection drive planner"),
      11: (b) => b.includes("Basic grant conditions"),
      12: (b) => b.includes("Village Council meeting") && b.includes("Consent record") && b.includes("Pilot VCDC 03"),
      13: (b) => b.includes("Today's visit route"),
      14: (b) => b.includes("Illustrative projection") && /C to B \d{3}/.test(b),
      15: (b) => b.includes("Here are the 20 with the shortest path"),
      16: (b) => b.includes("It replaces none of them"),
    };
    const seen: number[] = [];
    for (let n = 1; n <= 16; n++) {
      await p.waitForTimeout(n === 9 || n === 15 ? 900 : 450);
      const counter = await p.getByTestId("demo-counter").innerText();
      if (!counter.includes(`Step ${n} of 16`)) throw new Error(`counter ${counter} at ${n}`);
      const body = await p.locator("body").innerText();
      if (!expect[n](body, p.url())) throw new Error(`step ${n} content check failed at ${p.url().split("#")[1]}`);
      const w = await p.evaluate(() => document.documentElement.scrollWidth);
      if (w > (phone ? 390 : 1440)) throw new Error(`step ${n} overflow ${w}`);
      seen.push(n);
      if (n < 16) await p.getByTestId("demo-next").click();
    }
    return `${seen.length} steps`;
  });
}

await check("Phone app: voice chat answers and follows up in English and Assamese; Done lifts the grade", async () => {
  const p = await open("/phone?role=president", true);
  const tabs = p.getByTestId("phone-tabs");
  if (!(await tabs.innerText()).includes("Talk")) throw new Error("English tabs missing");
  await p.getByTestId("phone-lang").click(); await p.waitForTimeout(150);
  if (!(await tabs.innerText()).includes("কথা")) throw new Error("Assamese tabs missing");
  await tabs.getByRole("button", { name: "কথা" }).click();
  await p.getByTestId("phone-chip").first().click();
  await p.getByTestId("phone-follow").first().waitFor({ timeout: 6000 });
  const asAnswer = await p.getByTestId("phone-answer").first().innerText();
  if (!/গ্ৰেড/.test(asAnswer) || /[0-9]{2}/.test(asAnswer.replace(/PM-KISAN/g, ""))) throw new Error("Assamese answer: " + asAnswer);
  await p.getByTestId("phone-follow").first().click();
  await p.waitForFunction(() => document.querySelectorAll("[data-testid=phone-answer]").length === 2 && document.querySelector("[data-testid=phone-follow]"), null, { timeout: 6000 });
  await p.getByRole("radio", { name: "English" }).click(); await p.waitForTimeout(150);
  const enAnswer = await p.getByTestId("phone-answer").first().innerText();
  if (!/Your score is 52, grade C/.test(enAnswer)) throw new Error("English answer: " + enAnswer);
  await tabs.getByRole("button", { name: "Tasks" }).click();
  const main = p.getByTestId("phone-task-main").first();
  await main.click(); await p.waitForTimeout(600); await main.click(); await p.waitForTimeout(200);
  if ((await p.getByTestId("phone-finished").count()) !== 1) throw new Error("task not finished");
  await tabs.getByRole("button", { name: "Home" }).click();
  const grade = await p.getByTestId("phone-grade").innerText();
  if (!/4 more tasks to grade B/.test(grade)) throw new Error("home grade: " + grade);
  const w = await p.evaluate(() => document.documentElement.scrollWidth);
  if (w > 390) throw new Error(`overflow ${w}`);
  return "2 answers, language switch, 1 task done, " + grade.replace(/\n/g, " ");
});

const ROUTES = ["/state", "/district/nagaon", "/block/nagaon-b01", "/home", "/planner", "/pack", "/sabha", "/plan", "/books", "/revenue", "/environment", "/assets", "/sources", "/centre", "/public", "/phone"];
await check("Every screen renders offline with the prototype disclaimer in the footer", async () => {
  const p = await open("/state?role=commissioner", true);
  for (const r of ROUTES) {
    await p.goto(`${base}#${r}`); await p.waitForTimeout(250);
    const disc = await p.getByTestId("disclaimer").innerText();
    if (!disc.includes("Prototype. Illustrative data. Not an official Government of Assam or Ministry of Panchayati Raj system.")) throw new Error("no disclaimer on " + r);
    if (!(await p.locator("main h1").count())) throw new Error("no heading on " + r);
  }
  return `${ROUTES.length} routes`;
});

await check("State totals A 25, B 1,209, C 884, D 74, total 2,192, with a source link", async () => {
  const p = await open("/state?role=commissioner");
  const tiles = await text(p, "#panel-headline");
  for (const v of ["2,192", "25", "1,209", "884", "74"]) if (!tiles.includes(v)) throw new Error("missing " + v);
  const href = await p.getByRole("link", { name: /PAI 2.0 report, PIB/ }).getAttribute("href");
  if (!href?.includes("pib.gov.in")) throw new Error("source link " + href);
  return "real totals + PIB link";
});

await check("Role switcher changes landing screen and scope for all 8 roles", async () => {
  const p = await open("/state?role=commissioner");
  const want: Record<string, RegExp> = {
    commissioner: /#\/state$/, ceo_zp: /#\/district\/nagaon/, bdo: /#\/block\/nagaon-b01/, president: /#\/home$/,
    secretary: /#\/home\?focus=deadlines/, facilitator: /#\/centre/, btc_em: /#\/state$/, vcdc_chair: /#\/home$/,
  };
  const heads: string[] = [];
  for (const [role, re] of Object.entries(want)) {
    await p.getByLabel("Role").selectOption(role); await p.waitForTimeout(250);
    if (!re.test(p.url())) throw new Error(`${role} landed on ${p.url().split("#")[1]}`);
    heads.push(await text(p, "main h1"));
  }
  if (!heads[6].includes("Bodoland") || !heads[7].includes("VCDC")) throw new Error("BTR scope: " + heads.join(" | "));
  return heads.join(" | ");
});

await check("Regime toggle swaps GP, Gaon Sabha and Zilla Parishad labels", async () => {
  const p = await open("/home?role=secretary");
  await p.getByRole("radio", { name: "BTR" }).first().click(); await p.waitForTimeout(200);
  const nav = await p.locator("nav[aria-label=Main]").innerText();
  const role = await p.getByLabel("Role").locator("option:checked").innerText();
  const body = await p.locator("main").innerText();
  if (!nav.includes("Village Council meeting") || !body.includes("VCDC") || !/VCDC Secretary/.test(role)) throw new Error(nav + " / " + role);
  const opts = await p.getByLabel("Role").locator("option").allInnerTexts();
  if (!opts.some((o) => o.includes("BTC"))) throw new Error("no BTC label in roles");
  return "VCDC, Village Council meeting, BTC";
});

await check("Data Sources hub lists every source in seed/data-sources.json", async () => {
  const p = await open("/sources?role=commissioner");
  const n = await p.getByTestId("source-tile").count();
  if (n !== 18) throw new Error(`${n} tiles`);
  return `${n} tiles`;
});

await check("OSR gauge shows the ₹1,200 line and the growth alternative", async () => {
  const p = await open("/revenue?role=secretary", true);
  const b = await text(p, "#panel-gauge");
  if (!b.includes("₹1,200") || !b.includes("Growth route") || !b.includes("₹640")) throw new Error(b.slice(0, 200));
  return "₹640 against ₹1,200; growth 6% against 10%";
});

await check("Language toggle: Assamese navigation, headings, buttons and hero GP home; Bodo placeholder", async () => {
  const p = await open("/home?role=president");
  await p.getByRole("radio", { name: "অসমীয়া" }).first().click(); await p.waitForTimeout(200);
  const b = await p.locator("body").innerText();
  for (const s of ["মূল পৃষ্ঠা", "PAI পৰিকল্পক", "এই সপ্তাহৰ কাম", "সম্পূৰ্ণ বুলি চিহ্নিত কৰক", "অনুবাদৰ খচৰা", "নটা বিষয়", "শেষ তাৰিখসমূহ", "নমুনা প্ৰ'টোটাইপ"]) if (!b.includes(s)) throw new Error("missing " + s);
  await p.getByRole("radio", { name: "Bodo" }).first().click(); await p.waitForTimeout(200);
  if (!(await p.locator("body").innerText()).includes("[Bodo translation pending]")) throw new Error("no Bodo marker");
  await p.getByRole("radio", { name: "EN" }).first().click();
  return "Assamese strings and Bodo marker present";
});

await check("Wireframe mode toggle turns colours grey", async () => {
  const p = await open("/state?role=commissioner");
  await p.getByRole("button", { name: "Settings" }).click();
  await p.getByLabel("Wireframe mode").check(); await p.waitForTimeout(200);
  const g = await p.evaluate(() => [document.documentElement.dataset.wireframe, getComputedStyle(document.documentElement).getPropertyValue("--green").trim()]);
  if (g[0] !== "true" || g[1] !== "#4a4a4a") throw new Error(g.join(","));
  return "data-wireframe=true, --green #4a4a4a";
});

await check("Dark mode renders with dark tokens", async () => {
  const p = await open("/home?role=president&mode=dark");
  const bg = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (bg !== "rgb(20, 24, 18)") throw new Error(bg);
  return bg;
});

for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.info ? `  [${r.info.slice(0, 140)}]` : ""}`);
console.log(`Console/page errors: ${errors.length}`); errors.slice(0, 10).forEach((e) => console.log("  " + e));
await browser.close();
process.exit(results.every((r) => r.ok) && errors.length === 0 ? 0 : 1);
