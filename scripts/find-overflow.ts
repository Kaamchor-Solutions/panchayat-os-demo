// Lists elements wider than a 390 px viewport. Usage: npm run build:single && npx tsx scripts/find-overflow.ts "/state?role=commissioner"
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium" });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
for (const hash of process.argv.slice(2)) {
  await p.goto(`${pathToFileURL(resolve("dist-single/index.html")).href}#${hash}`);
  await p.evaluate(() => location.reload()); await p.waitForTimeout(600);
  const out = await p.evaluate(() => [...document.querySelectorAll("body *")]
    .filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1)
    .filter((e) => !e.parentElement || e.parentElement.getBoundingClientRect().right <= window.innerWidth + 1)
    .slice(0, 8).map((e) => `${e.tagName.toLowerCase()}.${(e.getAttribute("class") ?? "").slice(0, 70)} right=${Math.round(e.getBoundingClientRect().right)}`));
  console.log(hash, out);
}
await b.close();
