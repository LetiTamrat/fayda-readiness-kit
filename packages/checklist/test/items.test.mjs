// Checks the checklist data, and that it matches the prototype exactly (text, order, flags).
import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import { GROUPS, ORG_TYPES, DEFAULT_ORG_TYPE, ITEMS, kindOf, itemsFor } from "@fayda-kit/checklist";

// Read the prototype's own data. The literals are our own code in this repo.
const html = fs.readFileSync(import.meta.dirname + "/../../../prototype/template.html", "utf8");
const literal = (name) => {
  const m = html.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);`));
  assert.ok(m, `${name} not found in prototype/template.html`);
  return new Function(`return ${m[1]}`)();
};
const P_GOV = literal("GOV");
const P_GROUPS = literal("GROUPS");
const P_ITEMS = literal("ITEMS");
const P_OPTIONS = [...html.matchAll(/<option( selected)?>([^<]+)<\/option>/g)].map((m) => ({
  label: m[2],
  selected: !!m[1],
}));

// Deliberate wording changes since the prototype. Anything else must match exactly.
const CHANGED_DETAIL = {
  pre: "Use step 2 to test the whole chain before you submit.", // the web app calls its tabs steps
};

test("matches the prototype item for item", () => {
  assert.equal(ITEMS.length, P_ITEMS.length);
  P_ITEMS.forEach((p, n) => {
    const i = ITEMS[n];
    assert.equal(i.id, p.id);
    assert.equal(i.title, p.t);
    assert.equal(i.detail, CHANGED_DETAIL[i.id] ?? p.d);
    assert.equal(GROUPS.find((g) => g.id === i.group).title, P_GROUPS[p.g]);
    assert.equal(i.appliesTo, p.ap ?? "all");
    assert.equal(i.longLead, !!p.lead, `longLead of ${i.id}`);
    assert.equal(i.link?.href, p.link);
  });
});

test("groups and organisation types match the prototype", () => {
  assert.deepEqual(
    GROUPS.map((g) => g.title),
    P_GROUPS,
  );
  assert.deepEqual(
    ORG_TYPES.map((t) => t.label),
    P_OPTIONS.map((o) => o.label),
  );
  assert.deepEqual(
    ORG_TYPES.filter((t) => t.kind === "gov").map((t) => t.label),
    P_GOV,
  );
  assert.equal(DEFAULT_ORG_TYPE, P_OPTIONS.find((o) => o.selected).label);
});

test("government organisations get 15 items, non-government 18", () => {
  for (const t of ORG_TYPES) assert.equal(itemsFor(t.label).length, t.kind === "gov" ? 15 : 18, t.label);
  assert.ok(itemsFor("Judicial Organ").some((i) => i.id === "legis"));
  assert.ok(!itemsFor("Judicial Organ").some((i) => ["regno", "tin", "cr", "bl"].includes(i.id)));
  assert.ok(!itemsFor("UN Agencies").some((i) => i.id === "legis"));
});

test("unknown organisation type is treated as non-government, as in the prototype", () => {
  assert.equal(kindOf("Something else"), "ngo");
});

test("ids are unique and every item has a known group", () => {
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
  for (const i of ITEMS)
    assert.ok(
      GROUPS.some((g) => g.id === i.group),
      i.id,
    );
});

test("long-lead items are INSA clearance and the OV certificate", () => {
  assert.deepEqual(
    ITEMS.filter((i) => i.longLead).map((i) => i.id),
    ["insa", "ov"],
  );
});

test("only the financial institution type carries a note", () => {
  assert.deepEqual(
    ORG_TYPES.filter((t) => t.note).map((t) => t.label),
    ["Financial Institution"],
  );
});
