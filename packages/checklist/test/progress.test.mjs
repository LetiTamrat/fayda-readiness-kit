import test from "node:test";
import assert from "node:assert";
import { summaryText, statusOf } from "@fayda-kit/checklist";

test("summary with nothing started", () => {
  const t = summaryText("Judicial Organ", {});
  assert.ok(
    t.startsWith(
      "Fayda onboarding readiness (Judicial Organ)\nReady 0 of 15\n\nReady:\n- none\n\nIn progress:\n- none\n\nNot started:\n- Exact legal organisation name\n",
    ),
  );
  assert.ok(t.includes("- Establishment legislation number"));
  assert.ok(!t.includes("Tax ID"));
});

test("summary sorts items into ready, in progress and not started", () => {
  const t = summaryText("Private Company", { name: "yes", insa: "prog", ov: "yes", legis: "yes" });
  assert.ok(t.includes("Ready 2 of 18\n"), "an item that does not apply (legis) is not counted");
  assert.ok(
    t.includes(
      "Ready:\n- Exact legal organisation name\n- OV SSL certificate from a trusted certificate authority\n\nIn progress:\n- INSA security clearance certificate\n\nNot started:\n- Organisation email\n",
    ),
  );
});

test("missing status counts as not started", () => {
  assert.equal(statusOf({}, "name"), "no");
  assert.equal(statusOf({ name: "prog" }, "name"), "prog");
});
