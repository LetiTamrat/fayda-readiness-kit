// Run with: npm test
// Needs test certificates first: npm run certs
import test from "node:test";
import assert from "node:assert";
import { r } from "./helpers.mjs";
import { CertCheck } from "@fayda-kit/cert-check";

const ORG = "Example Trading PLC";
const titles = (res) => res.groups.flatMap((g) => g.items.filter((i) => i[0] !== "pass").map((i) => i[1]));
const run = (input, now) => CertCheck.check(input, now);
const base = () => ({ root: r("root.crt"), inter: r("int.crt"), leaf: r("leaf_ok.crt"), org: ORG });

test("valid chain passes with no problems", async () => {
  const res = await run(base());
  assert.equal(res.fails, 0);
  assert.equal(res.warns, 0);
  assert.equal(res.info.leaf.type, "OV");
});
test("name differing only in punctuation is flagged as a small difference", async () => {
  const res = await run({ ...base(), org: "Example Trading P.L.C." });
  assert.ok(titles(res).includes("Organisation name differs in small details"));
});
test("completely different name is flagged", async () => {
  const res = await run({ ...base(), org: "Another Company" });
  assert.ok(titles(res).includes("Organisation name does not match"));
});
test("DV certificate fails", async () => {
  const res = await run({ ...base(), leaf: r("leaf_dv.crt") });
  assert.ok(titles(res).includes("Domain Validated (DV) only"));
  assert.ok(titles(res).includes("No organisation name (O)"));
});
test("SHA-1 signature fails", async () => {
  const res = await run({ ...base(), leaf: r("leaf_sha1.crt") });
  assert.ok(titles(res).includes("Weak signature algorithm"));
});
test("expired certificate fails (checked with a future date)", async () => {
  const res = await run(base(), new Date(Date.now() + 2 * 365 * 86400000));
  assert.ok(titles(res).includes("Expired"));
});
test("self-signed partner certificate fails", async () => {
  const res = await run({ ...base(), inter: "", leaf: r("leaf_selfsigned.crt") });
  assert.ok(titles(res).includes("Partner certificate is self-signed"));
});
test("missing intermediate breaks the chain", async () => {
  const res = await run({ ...base(), inter: "" });
  assert.ok(titles(res).some((t) => t.startsWith("Partner certificate was not issued by this Root CA")));
});
test("root from another chain fails the signature check", async () => {
  const res = await run({ ...base(), root: r("root_other.crt") });
  assert.ok(titles(res).includes("Signature check failed: Intermediate → Root"));
});
test("root and intermediate swapped are detected", async () => {
  const res = await run({ ...base(), root: r("int.crt"), inter: r("root.crt") });
  assert.ok(titles(res).includes("Root and Intermediate look swapped"));
});
test("private key pasted by mistake is refused", async () => {
  const res = await run({ ...base(), leaf: r("leaf_ok.key") });
  assert.ok(titles(res).includes("Not a PEM certificate"));
});
test("damaged base64 is reported", async () => {
  const res = await run({ ...base(), leaf: "-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----" });
  assert.ok(titles(res).includes("Certificate cannot be read"));
});
