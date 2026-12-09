import type { CheckResult } from "@fayda-kit/cert-check";

export type Tone = "bad" | "warn" | "ok";

/** The badge and sentence in the result card. Wording as in the prototype. */
export function verdictText(r: Pick<CheckResult, "fails" | "warns">): { num: string; tone: Tone; text: string } {
  if (r.fails)
    return {
      num: String(r.fails),
      tone: "bad",
      text: `${r.fails === 1 ? "problem" : "problems"} to fix before you submit${r.warns ? `, plus ${r.warns} to confirm` : ""}.`,
    };
  if (r.warns)
    return {
      num: "!",
      tone: "warn",
      text: `No problems. ${r.warns === 1 ? "One thing" : r.warns + " things"} to confirm.`,
    };
  return { num: "✓", tone: "ok", text: "Ready to submit. Every check passed." };
}
