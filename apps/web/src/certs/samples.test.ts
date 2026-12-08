import { describe, expect, it } from "vitest";
import { check, findPrivateKey } from "@fayda-kit/cert-check";
import { SAMPLE_DV, SAMPLE_INTER, SAMPLE_OK, SAMPLE_ROOT } from "./samples";

const DAY = 86400000;

describe("sample certificates", () => {
  it("valid sample passes every check", async () => {
    const r = await check({ root: SAMPLE_ROOT, inter: SAMPLE_INTER, leaf: SAMPLE_OK, org: "Example Trading PLC" });
    expect([r.fails, r.warns]).toEqual([0, 0]);
  });
  it("problems sample shows the DV and organisation name problems", async () => {
    const r = await check({ root: SAMPLE_ROOT, inter: SAMPLE_INTER, leaf: SAMPLE_DV, org: "Example Trading P.L.C." });
    const titles = r.groups.flatMap((g) => g.items.filter((i) => i[0] === "fail").map((i) => i[1]));
    expect(titles).toContain("Domain Validated (DV) only");
    expect(titles).toContain("No organisation name (O)");
  });
  it("samples do not expire within 90 days (regenerate them if this fails)", async () => {
    const r = await check(
      { root: SAMPLE_ROOT, inter: SAMPLE_INTER, leaf: SAMPLE_OK, org: "Example Trading PLC" },
      new Date(Date.now() + 90 * DAY),
    );
    expect(r.fails).toBe(0);
  });
  it("contain no private keys", () => {
    for (const s of [SAMPLE_DV, SAMPLE_INTER, SAMPLE_OK, SAMPLE_ROOT]) expect(findPrivateKey(s)).toBeNull();
  });
});
