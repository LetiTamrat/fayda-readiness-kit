// Extra cases that pin down checker behaviour not covered by run-cases.js.
// Written against the original checker.js (now test/legacy/checker.cjs) before the TypeScript port.
// Needs test certificates first: npm run certs
import test from "node:test";
import assert from "node:assert";
import { r, x509 } from "./helpers.mjs";
import { CertCheck } from "@fayda-kit/cert-check";

const DAY = 86400000;
const ORG = "Example Trading PLC";
const run = (input, now) => CertCheck.check(input, now);
const base = () => ({ root: r("root.crt"), inter: r("int.crt"), leaf: r("leaf_ok.crt"), org: ORG });
const items = (res) =>
  res.groups.flatMap((g) => g.items.map((i) => ({ group: g.label, status: i[0], title: i[1], detail: i[2] })));
const find = (res, title) => items(res).find((i) => i.title === title);
const has = (res, title, status, group) => {
  const i = find(res, title);
  assert.ok(i, `expected "${title}" in ${JSON.stringify(items(res).map((x) => x.title))}`);
  if (status) assert.equal(i.status, status, `status of "${title}"`);
  if (group) assert.equal(i.group, group, `group of "${title}"`);
  return i;
};

test("valid chain: groups, order and facts", async () => {
  const res = await run(base());
  assert.deepEqual(
    res.groups.map((g) => g.label),
    ["Partner/Leaf", "Intermediate", "Root CA", "Chain"],
  );
  assert.deepEqual(
    items(res).map((i) => i.title),
    [
      "Valid PEM format",
      "X.509 version 3",
      "Within its validity dates",
      "Organisation Validated (OV)",
      "Organisation name matches exactly",
      "Valid PEM format",
      "X.509 version 3",
      "Within its validity dates",
      "Valid PEM format",
      "X.509 version 3",
      "Within its validity dates",
      "Self-signed root",
      "Partner certificate is signed by the Intermediate",
      "Intermediate is signed by the Root CA",
    ],
  );
  const L = res.info.leaf;
  assert.equal(L.o, ORG);
  assert.equal(L.cn, "app.example-trading.test");
  assert.match(L.issuer, /CN=Test OV Issuing CA/);
  assert.match(L.from, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(res.info.root.subject, /CN=Test Root CA/);
  assert.match(res.info.inter.subject, /CN=Test OV Issuing CA/);
});

test("all boxes empty: root and leaf are missing, intermediate is optional", async () => {
  const res = await run({ root: "", inter: "", leaf: "", org: "" });
  assert.deepEqual(
    res.groups.map((g) => g.label),
    ["Partner/Leaf", "Root CA"],
  );
  assert.equal(res.fails, 2);
  assert.equal(
    has(res, "Missing", "fail", "Partner/Leaf").detail,
    "Paste the Partner/Leaf certificate. It is required.",
  );
  assert.deepEqual(res.info, {});
});

test("begin marker without a certificate block gets the marker hint", async () => {
  const res = await run({ ...base(), leaf: "-----BEGIN FOO-----\nabc\n-----END FOO-----" });
  assert.match(has(res, "Not a PEM certificate", "fail").detail, /must start with -----BEGIN CERTIFICATE-----/);
});

test("plain text with no markers gets the no-markers hint", async () => {
  const res = await run({ ...base(), leaf: "hello" });
  assert.match(has(res, "Not a PEM certificate", "fail").detail, /^No -----BEGIN CERTIFICATE-----/);
});

test("private key gets the never-share warning", async () => {
  const res = await run({ ...base(), leaf: r("leaf_ok.key") });
  assert.match(has(res, "Not a PEM certificate", "fail").detail, /Never paste or share private keys/);
});

test("two certificates in one box warns and checks only the first", async () => {
  const res = await run({ ...base(), leaf: r("leaf_ok.crt") + "\n" + r("int.crt") });
  assert.match(has(res, "More than one certificate in this box", "warn", "Partner/Leaf").detail, /Found 2\./);
  assert.equal(res.info.leaf.o, ORG);
});

test("organisation name not entered warns", async () => {
  const res = await run({ ...base(), org: "   " });
  has(res, "Organisation name not entered", "warn");
  assert.equal(res.fails, 0);
});

test("organisation name with surrounding spaces still matches", async () => {
  const res = await run({ ...base(), org: "  " + ORG + " " });
  has(res, "Organisation name matches exactly", "pass");
});

test("organisation name differing only in case is a small difference", async () => {
  const res = await run({ ...base(), org: ORG.toUpperCase() });
  has(res, "Organisation name differs in small details", "fail");
});

test("EV certificate warns", async () => {
  const res = await run({ ...base(), leaf: r("leaf_ev.crt") });
  has(res, "Extended Validation (EV)", "warn");
  assert.equal(res.info.leaf.type, "EV");
  assert.equal(res.fails, 0);
});

test("IV certificate fails", async () => {
  const res = await run({ ...base(), leaf: r("leaf_iv.crt") });
  has(res, "Individual Validated (IV)", "fail");
  assert.equal(res.info.leaf.type, "IV");
});

test("unknown policy warns", async () => {
  const res = await run({ ...base(), leaf: r("leaf_nopol.crt") });
  has(res, "Validation type not shown", "warn");
  assert.equal(res.info.leaf.type, "Unknown");
});

test("1024-bit key fails", async () => {
  const res = await run({ ...base(), leaf: r("leaf_short.crt") });
  assert.equal(has(res, "Key too short", "fail").detail, "RSA 1024-bit. Use at least 2048 bits.");
});

test("certificate expiring within 30 days warns", async () => {
  const end = new x509.X509Certificate(r("leaf_ok.crt")).notAfter.getTime();
  const res = await run(base(), new Date(end - 10.5 * DAY));
  assert.match(has(res, "Expires soon", "warn", "Partner/Leaf").detail, /\(10 days\)/);
});

test("certificate not valid yet fails in every box", async () => {
  const res = await run(base(), new Date(Date.now() - 3 * DAY));
  assert.equal(items(res).filter((i) => i.title === "Not valid yet").length, 3);
});

test("version 1 certificate fails the version check", async () => {
  const res = await run({ ...base(), root: r("root_v1.crt"), inter: "" });
  const i = items(res).find((x) => x.group === "Root CA" && x.title === "Not X.509 version 3");
  assert.ok(i);
  assert.equal(i.detail, "This certificate is version 1. FaydaVerse requires version 3.");
  has(res, "Not a CA certificate", "fail", "Root CA");
});

test("leaf certificate in the root box is not a CA", async () => {
  const res = await run({ ...base(), root: r("leaf_ok.crt") });
  has(res, "Not a CA certificate", "fail", "Root CA");
  has(res, "Not a self-signed root", "warn", "Root CA");
});

test("CA certificate in the partner box fails", async () => {
  const res = await run({ ...base(), leaf: r("int.crt") });
  has(res, "This is a CA certificate", "fail", "Partner/Leaf");
});

test("intermediate from a different root name fails", async () => {
  const res = await run({ ...base(), root: r("root_diff.crt") });
  assert.match(has(res, "Intermediate was not issued by this Root CA", "fail", "Chain").detail, /CN=Other Root CA/);
});

test("partner certificate that outlives its intermediate warns", async () => {
  const res = await run({ ...base(), leaf: r("leaf_long.crt") });
  has(res, "Partner certificate outlives its intermediate", "warn", "Chain");
});

test("leaf with root only and no intermediate box names the root", async () => {
  const res = await run({ ...base(), inter: "" });
  assert.match(
    has(res, "Partner certificate was not issued by this Root CA", "fail").detail,
    /You may be missing the intermediate certificate\./,
  );
});

test("counts add up", async () => {
  const res = await run({ ...base(), leaf: r("leaf_dv.crt"), org: "" });
  const all = items(res);
  assert.equal(res.fails, all.filter((i) => i.status === "fail").length);
  assert.equal(res.warns, all.filter((i) => i.status === "warn").length);
});
