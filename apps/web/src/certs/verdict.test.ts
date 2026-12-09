import { describe, expect, it } from "vitest";
import { verdictText } from "./verdict";

describe("verdict wording matches the prototype", () => {
  it.each([
    [{ fails: 1, warns: 0 }, "1", "bad", "problem to fix before you submit."],
    [{ fails: 2, warns: 1 }, "2", "bad", "problems to fix before you submit, plus 1 to confirm."],
    [{ fails: 0, warns: 1 }, "!", "warn", "No problems. One thing to confirm."],
    [{ fails: 0, warns: 3 }, "!", "warn", "No problems. 3 things to confirm."],
    [{ fails: 0, warns: 0 }, "✓", "ok", "Ready to submit. Every check passed."],
  ])("%o", (r, num, tone, text) => {
    expect(verdictText(r)).toEqual({ num, tone, text });
  });
});
