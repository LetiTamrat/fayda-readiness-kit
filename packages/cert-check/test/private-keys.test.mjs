// Private keys must be refused with a warning wherever they turn up (CLAUDE.md hard rule 4).
// Keys here are generated fresh in memory for the test. Assertions never print key material.
import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import { generateKeyPairSync } from "node:crypto";
import { r } from "./helpers.mjs";
import { check, findPrivateKey, readCertificateFile, FILE_MESSAGES, MAX_CERT_FILE_BYTES } from "@fayda-kit/cert-check";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const KEYS = {
  pkcs8: privateKey.export({ type: "pkcs8", format: "pem" }),
  pkcs1: privateKey.export({ type: "pkcs1", format: "pem" }),
  encrypted: privateKey.export({ type: "pkcs8", format: "pem", cipher: "aes-256-cbc", passphrase: "test-only" }),
  jwk: JSON.stringify(privateKey.export({ format: "jwk" })),
  jwkPretty: JSON.stringify(privateKey.export({ format: "jwk" }), null, 2),
  jwkBase64: Buffer.from(JSON.stringify(privateKey.export({ format: "jwk" }))).toString("base64"),
  jwkBase64Url: Buffer.from(JSON.stringify(privateKey.export({ format: "jwk" }))).toString("base64url"),
  jwkBase64Wrapped: Buffer.from(JSON.stringify(privateKey.export({ format: "jwk" })))
    .toString("base64")
    .replace(/.{64}/g, "$&\n"),
  jwkSet: JSON.stringify({ keys: [privateKey.export({ format: "jwk" })] }),
  fromTestCerts: r("leaf_ok.key"),
};
const NOT_KEYS = {
  certificate: r("leaf_ok.crt"),
  certificateBodyOnly: r("leaf_ok.crt").replace(/-----[A-Z ]+-----/g, ""),
  publicPem: publicKey.export({ type: "spki", format: "pem" }),
  publicJwk: JSON.stringify(publicKey.export({ format: "jwk" })),
  publicJwkBase64: Buffer.from(JSON.stringify(publicKey.export({ format: "jwk" }))).toString("base64"),
  empty: "",
  text: "Example Trading PLC",
  brokenJson: "{ kty: RSA, d: ",
};
const ORG = "Example Trading PLC";
const base = () => ({ root: r("root.crt"), inter: r("int.crt"), leaf: r("leaf_ok.crt"), org: ORG });
const titlesIn = (res, label) => res.groups.find((g) => g.label === label)?.items.map((i) => i[1]) ?? [];
const enc = (s) => new TextEncoder().encode(s);

test("findPrivateKey spots every private key form", () => {
  for (const [name, k] of Object.entries(KEYS)) assert.ok(findPrivateKey(k), `${name} was not detected`);
  assert.equal(findPrivateKey(KEYS.jwkBase64), "jwk");
  assert.equal(findPrivateKey(KEYS.pkcs1), "pem");
});

test("findPrivateKey ignores certificates, public keys and ordinary text", () => {
  for (const [name, t] of Object.entries(NOT_KEYS)) assert.equal(findPrivateKey(t), null, `${name} was flagged`);
});

test("a certificate pasted together with its key is refused, in any box", async () => {
  for (const [box, label] of [
    ["leaf", "Partner/Leaf"],
    ["inter", "Intermediate"],
    ["root", "Root CA"],
  ]) {
    for (const where of ["before", "after"]) {
      const cert = base()[box];
      const text = where === "before" ? KEYS.pkcs8 + "\n" + cert : cert + "\n" + KEYS.pkcs8;
      const res = await check({ ...base(), [box]: text });
      assert.deepEqual(titlesIn(res, label), ["Private key found"], `${box}, key ${where}`);
      assert.ok(res.fails >= 1);
    }
  }
});

test("refused leaf box is not checked further, so no leaf facts are shown", async () => {
  const res = await check({ ...base(), leaf: r("leaf_ok.crt") + KEYS.pkcs1 });
  assert.equal(res.info.leaf, undefined);
});

test("a JWK pasted on its own gets the never-share warning", async () => {
  for (const name of ["jwk", "jwkBase64", "jwkBase64Wrapped"]) {
    const res = await check({ ...base(), leaf: KEYS[name] });
    const item = res.groups[0].items[0];
    assert.equal(item[1], "Not a PEM certificate", name);
    assert.match(item[2], /Never paste or share private keys/, name);
  }
});

test("file loader: PEM certificate is used as it is", () => {
  const out = readCertificateFile(enc(r("leaf_ok.crt") + "\n\n"));
  assert.equal(out.ok, true);
  assert.equal(out.converted, false);
  assert.equal(out.pem, r("leaf_ok.crt").trim());
});

test("file loader: binary DER certificate is converted to the same PEM", () => {
  const out = readCertificateFile(new Uint8Array(fs.readFileSync(import.meta.dirname + "/certs/leaf_ok.der")));
  assert.equal(out.ok, true);
  assert.equal(out.converted, true);
  assert.equal(out.message, FILE_MESSAGES.converted);
  assert.equal(out.pem.replace(/\s/g, ""), r("leaf_ok.crt").replace(/\s/g, ""));
});

test("file loader: key files are refused and their content is not returned", () => {
  for (const [name, k] of Object.entries(KEYS)) {
    const out = readCertificateFile(enc(k));
    assert.equal(out.ok, false, name);
    assert.equal(out.reason, "private-key", name);
    assert.equal(out.pem, undefined, name);
    assert.equal(out.message, FILE_MESSAGES.privateKey);
  }
});

test("file loader: a key file that also has the certificate is refused", () => {
  const out = readCertificateFile(enc(r("leaf_ok.crt") + "\n" + r("leaf_ok.key")));
  assert.equal(out.reason, "private-key");
});

test("file loader: a .p12 bundle is refused as not a certificate", () => {
  const out = readCertificateFile(new Uint8Array(fs.readFileSync(import.meta.dirname + "/certs/leaf_ok.p12")));
  assert.equal(out.ok, false);
  assert.equal(out.reason, "not-certificate");
  assert.match(out.message, /\.p12 or \.pfx/);
});

test("file loader: random binary and huge files are refused", () => {
  assert.equal(readCertificateFile(new Uint8Array([1, 2, 3, 4, 5])).reason, "not-certificate");
  assert.equal(readCertificateFile(new Uint8Array(MAX_CERT_FILE_BYTES + 1)).reason, "too-large");
});
