import { expect, it } from "vitest";
import { viewFromHash } from "./route";

it("routes like the prototype", () => {
  expect(viewFromHash("#certificates")).toBe("certificates");
  for (const h of ["", "#", "#checklist", "#other"]) expect(viewFromHash(h)).toBe("checklist");
});
