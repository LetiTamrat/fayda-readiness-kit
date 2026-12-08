import type { CheckResult } from "@fayda-kit/cert-check";

/** The big number and sentence in the verdict box, worded exactly as in the prototype. */
export function verdictText(r: Pick<CheckResult, "fails" | "warns">): { num: string; bad: boolean; text: string } {
  if (r.fails)
    return {
      num: String(r.fails),
      bad: true,
      text: `${r.fails === 1 ? "problem" : "problems"} to fix before you submit${r.warns ? `, plus ${r.warns} to confirm` : ""}.`,
    };
  if (r.warns)
    return {
      num: String(r.warns),
      bad: false,
      text: `No problems. ${r.warns === 1 ? "One thing" : r.warns + " things"} to confirm.`,
    };
  return { num: "✓", bad: false, text: "Ready to submit. Every check passed." };
}
