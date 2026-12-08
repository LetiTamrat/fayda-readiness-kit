// Parity test: the TypeScript port must give exactly the same results as the original checker.js
// (kept unchanged in test/legacy/ as a reference only; it is not shipped).
// Runs both over every combination of the test certificates, odd inputs, names and dates.
import test from "node:test";
import assert from "node:assert";
import { createRequire } from "node:module";
import { webcrypto } from "node:crypto";
import { r } from "./helpers.mjs";
import { check } from "@fayda-kit/cert-check";

const require = createRequire(import.meta.url);
globalThis.x509 = require("@peculiar/x509");
globalThis.x509.cryptoProvider.set(webcrypto);
const Legacy = require("./legacy/checker.cjs");

// Only the plain-data parts are compared. The parsed certificate objects on each box come
// from two different library instances, so they cannot be compared directly.
const plain = (res) => ({
  groups: res.groups.map((g) => ({ label: g.label, items: g.items })),
  fails: res.fails,
  warns: res.warns,
  info: res.info,
});

const DAY = 86400000;
const leafCert = new globalThis.x509.X509Certificate(r("leaf_ok.crt"));
const leafStart = leafCert.notBefore.getTime();
const leafEnd = leafCert.notAfter.getTime();
const NOWS = [
  undefined,
  new Date(Date.now() - 3 * DAY), // not valid yet
  new Date(leafStart - 1), // one millisecond before the leaf is valid
  new Date(leafStart), // first moment of validity
  new Date(leafEnd - 10.5 * DAY), // leaf expires soon
  new Date(leafEnd - 30.5 * DAY), // 30 days left: just outside "expires soon"
  new Date(leafEnd - 29.5 * DAY), // 29 days left: just inside "expires soon"
  new Date(leafEnd - 1), // last moment of validity
  new Date(leafEnd + 1), // just expired
  new Date(Date.now() + 4 * 365 * DAY), // leaf and intermediate expired
];
const ODD = [
  "",
  "   ",
  "hello",
  "-----BEGIN FOO-----\nabc\n-----END FOO-----",
  "-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----",
  r("leaf_ok.key"),
];
const LEAVES = [
  ...[
    "leaf_ok",
    "leaf_dv",
    "leaf_sha1",
    "leaf_ev",
    "leaf_iv",
    "leaf_nopol",
    "leaf_long",
    "leaf_short",
    "leaf_selfsigned",
    "int",
    "root",
  ].map((f) => r(f + ".crt")),
  r("leaf_ok.crt") + "\n" + r("int.crt"),
  ...ODD,
];
const INTERS = ["", r("int.crt"), r("root.crt"), r("leaf_ok.crt"), "hello"];
const ROOTS = [
  "",
  r("root.crt"),
  r("root_other.crt"),
  r("root_diff.crt"),
  r("root_v1.crt"),
  r("int.crt"),
  r("leaf_ok.crt"),
];
const ORGS = ["Example Trading PLC", "example trading p.l.c.", "", "Another Company"];

test("TypeScript port matches the original checker on every combination", async () => {
  let runs = 0;
  const mismatches = [];
  for (const leaf of LEAVES)
    for (const inter of INTERS)
      for (const root of ROOTS) {
        // Vary names and dates on a subset to keep the run short but still cover every pairing.
        const orgs = inter === INTERS[1] && root === ROOTS[1] ? ORGS : [ORGS[0]];
        const nows = inter === INTERS[1] && root === ROOTS[1] ? NOWS : [undefined, NOWS[3]];
        for (const org of orgs)
          for (const now of nows) {
            const input = { root, inter, leaf, org };
            const a = plain(await Legacy.check(input, now));
            const b = plain(await check(input, now));
            runs++;
            try {
              assert.deepStrictEqual(b, a);
            } catch {
              if (mismatches.length < 5)
                mismatches.push({
                  leaf: leaf.slice(0, 40),
                  inter: inter.slice(0, 40),
                  root: root.slice(0, 40),
                  org,
                  now,
                  a,
                  b,
                });
            }
          }
      }
  assert.equal(mismatches.length, 0, JSON.stringify(mismatches, null, 1).slice(0, 4000));
  assert.ok(runs > 500, `only ${runs} combinations ran`);
});
