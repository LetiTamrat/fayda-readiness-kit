// @vitest-environment node
// Every text colour must be readable on the backgrounds it is used on: WCAG AA, 4.5:1, in light and dark mode.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
const tokens: Record<string, [string, string]> = {};
for (const m of css.matchAll(/--([a-z-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/gi))
  tokens[m[1] as string] = [m[2] as string, m[3] as string];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
const color = (name: string, mode: 0 | 1) => (name.startsWith("#") ? name : (tokens[name]?.[mode] as string));

// [text, background] pairs as used in styles.css.
const PAIRS: [string, string][] = [
  ["ink", "bg"],
  ["ink", "surface"],
  ["muted", "bg"],
  ["muted", "surface"],
  ["primary", "surface"],
  ["primary", "bg"],
  ["on-primary", "primary"],
  ["on-primary", "primary-hover"],
  ["ink", "primary-soft"],
  ["warn", "warn-soft"],
  ["warn", "surface"],
  ["ok", "ok-soft"],
  ["bad", "bad-soft"],
  ["ink", "bad-soft"],
  ["ink", "warn-soft"],
  ["ink", "ok-soft"],
  ["muted", "bad-soft"],
  ["muted", "warn-soft"],
  ["muted", "ok-soft"],
  ["on-primary", "ok"],
  ["on-bad", "bad"],
];

describe("colour contrast", () => {
  it("found the colour tokens", () => {
    expect(Object.keys(tokens).length).toBeGreaterThan(15);
  });
  for (const [mode, name] of [
    [0, "light"],
    [1, "dark"],
  ] as const) {
    it.each(PAIRS)(`${name}: %s on %s is at least 4.5:1`, (fg, bg) => {
      expect(ratio(color(fg, mode), color(bg, mode))).toBeGreaterThanOrEqual(4.5);
    });
  }
});
