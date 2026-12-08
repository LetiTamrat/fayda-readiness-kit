// Fayda certificate pre-check.
// Runs entirely on the user's device (browser or Node). It never uploads or sends anything.
// Ported from the original checker.js with identical behaviour; test/parity.mjs compares the two.
import * as x509 from "@peculiar/x509";
import { findPrivateKey } from "./secrets.js";

export type Status = "pass" | "warn" | "fail";
/** One result row: [status, title, detail]. Detail may be an empty string. */
export type CheckItem = [status: Status, title: string, detail: string];

export interface CheckGroup {
  label: string;
  items: CheckItem[];
  /** Present on the three certificate boxes: the parsed certificate, or null if it could not be read. */
  cert?: x509.X509Certificate | null;
}

export type LeafType = "OV" | "EV" | "DV" | "IV" | "Unknown";

export interface LeafInfo {
  o: string;
  cn: string;
  issuer: string;
  from: string;
  to: string;
  type: LeafType;
}

export interface CaInfo {
  subject: string;
  to: string;
}

export interface CheckInfo {
  leaf?: LeafInfo;
  inter?: CaInfo;
  root?: CaInfo;
}

export interface CheckInput {
  /** Root CA certificate, PEM text. Required. */
  root: string;
  /** Intermediate certificate, PEM text. Optional: may be empty. */
  inter: string;
  /** Partner/Leaf certificate, PEM text. Required. */
  leaf: string;
  /** Organisation name exactly as it will be typed in the portal form. */
  org: string;
}

export interface CheckResult {
  groups: CheckGroup[];
  fails: number;
  warns: number;
  info: CheckInfo;
}

interface Box extends CheckGroup {
  cert: x509.X509Certificate | null;
}

// CA/Browser Forum certificate policy OIDs.
const OID = { ov: "2.23.140.1.2.2", dv: "2.23.140.1.2.1", ev: "2.23.140.1.1", iv: "2.23.140.1.2.3" };
const DAY = 86400000;

function blocks(text: string): string[] {
  return (text || "").match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) || [];
}

// X.509 version from the DER bytes: v3 has an explicit [0] version field equal to 2.
// Note: bytes past the end read as undefined, exactly as in the original.
function derVersion(buf: ArrayBuffer): number | null {
  const b = new Uint8Array(buf);
  let i = 0;
  const byte = (n: number): number => b[n] as number;
  const head = (): number => {
    i++;
    let l = byte(i++);
    if (l & 0x80) {
      const n = l & 0x7f;
      l = 0;
      for (let k = 0; k < n; k++) l = l * 256 + byte(i++);
    }
    return l;
  };
  if (byte(0) !== 0x30) return null;
  head();
  if (byte(i) !== 0x30) return null;
  head();
  if (byte(i) !== 0xa0) return 1;
  head();
  if (byte(i) !== 0x02) return null;
  head();
  return byte(i) + 1;
}

function parseBox(label: string, text: string, required: boolean): Box {
  const out: Box = { label, cert: null, items: [] };
  const t = (text || "").trim();
  if (!t) {
    if (required) out.items.push(["fail", "Missing", `Paste the ${label} certificate. It is required.`]);
    return out;
  }
  const bl = blocks(t);
  const privateKey = findPrivateKey(t);
  // A private key next to a certificate: refuse the whole box (hard rule 4). Added after the port.
  if (bl.length && privateKey) {
    out.items.push([
      "fail",
      "Private key found",
      "This box has a private key as well as a certificate, so nothing in it was checked. Delete the key and keep only the certificate. Never share your private key with anyone.",
    ]);
    return out;
  }
  if (!bl.length) {
    const hasBegin = t.includes("-----BEGIN"),
      key = /PRIVATE KEY/.test(t) || !!privateKey;
    out.items.push([
      "fail",
      "Not a PEM certificate",
      key
        ? "This looks like a private key. Never paste or share private keys. Paste the certificate instead."
        : hasBegin
          ? "The text must start with -----BEGIN CERTIFICATE----- and end with -----END CERTIFICATE-----."
          : "No -----BEGIN CERTIFICATE----- / -----END CERTIFICATE----- markers found.",
    ]);
    return out;
  }
  if (bl.length > 1)
    out.items.push([
      "warn",
      "More than one certificate in this box",
      `Found ${bl.length}. Only the first is checked here. Put each certificate in its own box.`,
    ]);
  try {
    out.cert = new x509.X509Certificate(bl[0] as string);
    out.items.push(["pass", "Valid PEM format", "Markers and base64 content are readable."]);
  } catch {
    out.items.push([
      "fail",
      "Certificate cannot be read",
      "The base64 content is damaged or incomplete. Copy the whole file again.",
    ]);
  }
  return out;
}

function field(cert: x509.X509Certificate, f: string): string {
  try {
    return (cert.subjectName.getField(f) || [])[0] || "";
  } catch {
    return "";
  }
}
function fmt(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function norm(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

async function common(box: Box, now: Date, { mustBeCA }: { mustBeCA: boolean }): Promise<boolean> {
  const c = box.cert as x509.X509Certificate,
    it = box.items;
  const v = derVersion(c.rawData);
  it.push(
    v === 3
      ? ["pass", "X.509 version 3", ""]
      : [
          "fail",
          "Not X.509 version 3",
          `This certificate is version ${v || "unknown"}. FaydaVerse requires version 3.`,
        ],
  );
  const days = Math.floor((c.notAfter.getTime() - now.getTime()) / DAY);
  if (now < c.notBefore) it.push(["fail", "Not valid yet", `Valid from ${fmt(c.notBefore)}.`]);
  else if (days < 0) it.push(["fail", "Expired", `Expired on ${fmt(c.notAfter)}.`]);
  else if (days < 30)
    it.push(["warn", "Expires soon", `Expires on ${fmt(c.notAfter)} (${days} days). Renew before submitting.`]);
  else it.push(["pass", "Within its validity dates", `${fmt(c.notBefore)} to ${fmt(c.notAfter)}.`]);
  const hash = c.signatureAlgorithm?.hash as { name?: string } | string | undefined;
  const h = ((typeof hash === "object" && hash?.name) || "").toUpperCase();
  if (/SHA-?1$|MD5/.test(h))
    it.push([
      "fail",
      "Weak signature algorithm",
      `Signed with ${h}. Use a certificate signed with SHA-256 or stronger.`,
    ]);
  const bc = c.getExtension(x509.BasicConstraintsExtension);
  const isCA = !!(bc && bc.ca);
  if (mustBeCA && !isCA)
    it.push([
      "fail",
      "Not a CA certificate",
      "This box needs a certificate authority certificate. Check you pasted it in the right box.",
    ]);
  if (!mustBeCA && isCA)
    it.push([
      "fail",
      "This is a CA certificate",
      "The partner certificate must be your organisation's own certificate, not a CA certificate. Check the boxes.",
    ]);
  const alg = c.publicKey.algorithm as Algorithm & { modulusLength?: number };
  if (alg.name === "RSASSA-PKCS1-v1_5" || alg.name === "RSA-PSS" || /RSA/i.test(alg.name)) {
    const bits = alg.modulusLength;
    if (bits && bits < 2048) it.push(["fail", "Key too short", `RSA ${bits}-bit. Use at least 2048 bits.`]);
  }
  return isCA;
}

async function signedBy(child: x509.X509Certificate, parent: x509.X509Certificate): Promise<boolean> {
  try {
    return await child.verify({ publicKey: parent.publicKey, signatureOnly: true });
  } catch {
    return false;
  }
}

/**
 * Check a certificate chain for Fayda partner registration.
 * @param input PEM text for each box, and the organisation name as it will be typed in the portal.
 * @param now The date to check validity against. Defaults to now.
 */
export async function check({ root, inter, leaf, org }: CheckInput, now: Date = new Date()): Promise<CheckResult> {
  const R = parseBox("Root CA", root, true);
  const I = parseBox("Intermediate", inter, false);
  const L = parseBox("Partner/Leaf", leaf, true);
  const chain: CheckGroup = { label: "Chain", items: [] };
  const info: CheckInfo = {};

  if (L.cert) {
    const c = L.cert;
    await common(L, now, { mustBeCA: false });
    const o = field(c, "O");
    const leafInfo: Omit<LeafInfo, "type"> & { type?: LeafType } = {
      o,
      cn: field(c, "CN"),
      issuer: c.issuer,
      from: fmt(c.notBefore),
      to: fmt(c.notAfter),
    };
    info.leaf = leafInfo as LeafInfo;
    const pol = c.getExtension(x509.CertificatePolicyExtension);
    const ps = pol ? pol.policies : [];
    if (ps.includes(OID.ov)) {
      leafInfo.type = "OV";
      L.items.push(["pass", "Organisation Validated (OV)", "The certificate carries the OV policy."]);
    } else if (ps.includes(OID.ev)) {
      leafInfo.type = "EV";
      L.items.push([
        "warn",
        "Extended Validation (EV)",
        "EV also validates the organisation. The portal asks for OV, so confirm EV is accepted.",
      ]);
    } else if (ps.includes(OID.dv)) {
      leafInfo.type = "DV";
      L.items.push([
        "fail",
        "Domain Validated (DV) only",
        "FaydaVerse requires an OV certificate. A DV certificate does not prove the organisation, so buy an OV certificate.",
      ]);
    } else if (ps.includes(OID.iv)) {
      leafInfo.type = "IV";
      L.items.push([
        "fail",
        "Individual Validated (IV)",
        "This validates a person, not an organisation. FaydaVerse requires OV.",
      ]);
    } else {
      leafInfo.type = "Unknown";
      L.items.push([
        "warn",
        "Validation type not shown",
        "No standard OV/DV policy found. Ask your certificate authority to confirm it is an OV certificate.",
      ]);
    }
    if (!o)
      L.items.push([
        "fail",
        "No organisation name (O)",
        "The certificate has no O field. OV certificates must include your organisation name.",
      ]);
    else if (!org.trim())
      L.items.push([
        "warn",
        "Organisation name not entered",
        `Certificate says "${o}". Enter the exact name you will type in the portal to compare.`,
      ]);
    else if (o === org.trim()) L.items.push(["pass", "Organisation name matches exactly", `"${o}"`]);
    else if (norm(o) === norm(org))
      L.items.push([
        "fail",
        "Organisation name differs in small details",
        `Certificate: "${o}". You entered: "${org.trim()}". They must match character for character, including capitals, spaces and punctuation.`,
      ]);
    else
      L.items.push([
        "fail",
        "Organisation name does not match",
        `Certificate: "${o}". You entered: "${org.trim()}". Use the exact certificate name in the portal form, or get a new certificate.`,
      ]);
    if (await c.isSelfSigned())
      chain.items.push([
        "fail",
        "Partner certificate is self-signed",
        "It must be issued by a trusted certificate authority, not created by yourself.",
      ]);
  }
  if (I.cert) {
    await common(I, now, { mustBeCA: true });
    info.inter = { subject: I.cert.subject, to: fmt(I.cert.notAfter) };
  }
  if (R.cert) {
    await common(R, now, { mustBeCA: true });
    info.root = { subject: R.cert.subject, to: fmt(R.cert.notAfter) };
    const self = await R.cert.isSelfSigned();
    R.items.push(
      self
        ? ["pass", "Self-signed root", ""]
        : [
            "warn",
            "Not a self-signed root",
            "This looks like an intermediate. If so, move it to the Intermediate box and paste the real root here.",
          ],
    );
  }

  if (I.cert && R.cert && (await I.cert.isSelfSigned()) && !(await R.cert.isSelfSigned()))
    chain.items.push([
      "fail",
      "Root and Intermediate look swapped",
      "The certificate in the Intermediate box is a self-signed root, and the one in the Root CA box is not. Swap them.",
    ]);
  // Chain links
  if (L.cert && (I.cert || R.cert)) {
    const up = (I.cert || R.cert) as x509.X509Certificate,
      upName = I.cert ? "Intermediate" : "Root CA";
    if (L.cert.issuer !== up.subject)
      chain.items.push([
        "fail",
        `Partner certificate was not issued by this ${upName}`,
        `Issuer on the partner certificate: ${L.cert.issuer}. Subject of the ${upName}: ${up.subject}.${I.cert ? "" : " You may be missing the intermediate certificate."}`,
      ]);
    else if (!(await signedBy(L.cert, up)))
      chain.items.push([
        "fail",
        `Signature check failed: Partner → ${upName}`,
        "Names match but the signature does not. The certificates may be from different chains.",
      ]);
    else chain.items.push(["pass", `Partner certificate is signed by the ${upName}`, ""]);
  }
  if (I.cert && R.cert) {
    if (I.cert.issuer !== R.cert.subject)
      chain.items.push([
        "fail",
        "Intermediate was not issued by this Root CA",
        `Issuer on the intermediate: ${I.cert.issuer}. Subject of the root: ${R.cert.subject}.`,
      ]);
    else if (!(await signedBy(I.cert, R.cert)))
      chain.items.push([
        "fail",
        "Signature check failed: Intermediate → Root",
        "Names match but the signature does not.",
      ]);
    else chain.items.push(["pass", "Intermediate is signed by the Root CA", ""]);
  }
  if (L.cert && R.cert && I.cert && L.cert.notAfter > I.cert.notAfter)
    chain.items.push([
      "warn",
      "Partner certificate outlives its intermediate",
      `The intermediate expires on ${fmt(I.cert.notAfter)}, before the partner certificate.`,
    ]);

  const groups: CheckGroup[] = [L, I, R, chain].filter((g) => g.items.length);
  const all = groups.flatMap((g) => g.items);
  const fails = all.filter((x) => x[0] === "fail").length,
    warns = all.filter((x) => x[0] === "warn").length;
  return { groups, fails, warns, info };
}

/** Same shape as the original global `CertCheck` object. */
export const CertCheck = { check };
