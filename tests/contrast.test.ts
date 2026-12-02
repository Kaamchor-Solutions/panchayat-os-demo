// Text contrast >= 4.5:1 for the token pairs the UI uses.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const css = readFileSync("src/styles.css", "utf8");
function block(sel: RegExp): Record<string, string> {
  const m = css.match(sel); if (!m) throw new Error("block not found " + sel);
  return Object.fromEntries([...m[1].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((x) => [x[1], x[2]]));
}
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = (h: string) => { const [r, g, b] = hex(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a: string, b: string, w: number) => "#" + hex(a).map((c, i) => Math.round((c * w + hex(b)[i] * (1 - w)) * 255).toString(16).padStart(2, "0")).join("");

const light = block(/:root \{([^}]*)\}/);
const dark = block(/:root\[data-theme="dark"\] \{([^}]*)\}/);
const PAIRS: [string, string][] = [
  ["ink", "bg"], ["ink", "card"], ["muted", "bg"], ["muted", "card"],
  ["green", "green-soft"], ["amber-ink", "amber-soft"], ["red", "red-soft"], ["blue", "blue-soft"], ["brown", "brown-soft"],
  ["green", "card"], ["blue", "card"], ["red", "card"],
];

describe("contrast", () => {
  for (const [name, t] of [["light", light], ["dark", dark]] as const) {
    it(`${name} token pairs reach 4.5:1`, () => {
      const tt = { ...light, ...t };
      const fails = PAIRS.map(([f, b]) => [f, b, ratio(tt[f], tt[b])] as const).filter((x) => x[2] < 4.5);
      expect(fails.map((x) => `${x[0]} on ${x[1]}: ${x[2].toFixed(2)}`)).toEqual([]);
    });
  }
  it("light: labels on solid fills (green, grade B, amber fill, red)", () => {
    expect(ratio(light.card, light.green)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(light.ink, mix(light.green, light.card, 0.6))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(light.card, light["amber-fill"])).toBeGreaterThanOrEqual(4.5);
    expect(ratio(light.card, light.red)).toBeGreaterThanOrEqual(4.5);
  });
  it("dark: labels on solid fills", () => {
    const d = { ...light, ...dark };
    expect(ratio(d.card, d.green)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(d.card, mix(d.green, d.card, 0.8))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(d.card, "#e0a84a")).toBeGreaterThanOrEqual(4.5);
  });
});
