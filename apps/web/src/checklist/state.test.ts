import { describe, expect, it } from "vitest";
import { exportFileName, initialState, loadState, saveState, STORAGE_KEY } from "./state";

const store = (v: string | null) => ({ getItem: (k: string) => (k === STORAGE_KEY ? v : null) });

describe("checklist state", () => {
  it("uses the prototype's storage key, so the format stays compatible", () => {
    expect(STORAGE_KEY).toBe("fayda-ready-v1");
  });
  it("loads saved progress", () => {
    const s = { type: "Judicial Organ", st: { name: "yes" } };
    expect(loadState(store(JSON.stringify(s)))).toEqual(s);
  });
  it("starts fresh on missing, broken or wrong-shaped data", () => {
    for (const v of [null, "{oops", '{"type":"x"}', "42"]) expect(loadState(store(v))).toEqual(initialState());
  });
  it("starts fresh when storage throws", () => {
    expect(
      loadState({
        getItem: () => {
          throw new Error("blocked");
        },
      }),
    ).toEqual(initialState());
  });
  it("saves, and ignores storage errors", () => {
    let saved = "";
    saveState({ type: "UN Agencies", st: {} }, { setItem: (_k, v) => (saved = v) });
    expect(JSON.parse(saved)).toEqual({ type: "UN Agencies", st: {} });
    expect(() =>
      saveState(initialState(), {
        setItem: () => {
          throw new Error("full");
        },
      }),
    ).not.toThrow();
  });
  it("names the export file by date", () => {
    expect(exportFileName(new Date("2026-12-08T10:00:00Z"))).toBe("fayda-readiness-2026-12-08.txt");
  });
});
