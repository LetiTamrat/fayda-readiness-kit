// Reading a certificate file the user picked. Runs on the device only; nothing is uploaded.
import * as x509 from "@peculiar/x509";
import { findPrivateKey } from "./secrets.js";

/** Certificates are a few kilobytes. Anything far bigger is the wrong file. */
export const MAX_CERT_FILE_BYTES = 1_000_000;

export type CertFileResult =
  | { ok: true; pem: string; converted: boolean; message: string }
  | { ok: false; reason: "private-key" | "not-certificate" | "too-large"; message: string };

export const FILE_MESSAGES = {
  converted: "This file was binary (DER). Converted to PEM text above: the portal needs this text version.",
  privateKey:
    "This file contains a private key, so it was not loaded. Never share your private key with anyone. Load the certificate file (.crt or .cer) instead.",
  notCertificate:
    "This file is not a certificate. If it is a .p12 or .pfx file, it contains your private key: do not share it. Ask your certificate authority for the certificate as a .crt or .cer file.",
  tooLarge: "This file is too large to be a certificate. Check you picked the right file.",
} as const;

function toPem(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i] as number);
  const lines = btoa(s).match(/.{1,64}/g) ?? [];
  return "-----BEGIN CERTIFICATE-----\n" + lines.join("\n") + "\n-----END CERTIFICATE-----";
}

/**
 * Turn the bytes of a picked file into PEM text for a certificate box.
 * PEM text is used as it is. A binary (DER) certificate is converted to PEM.
 * Files holding a private key, and anything that is not a certificate, are refused.
 */
export function readCertificateFile(bytes: Uint8Array<ArrayBuffer>): CertFileResult {
  if (bytes.length > MAX_CERT_FILE_BYTES) return { ok: false, reason: "too-large", message: FILE_MESSAGES.tooLarge };
  const text = new TextDecoder().decode(bytes);
  if (findPrivateKey(text)) return { ok: false, reason: "private-key", message: FILE_MESSAGES.privateKey };
  if (/BEGIN CERTIFICATE/.test(text)) return { ok: true, pem: text.trim(), converted: false, message: "" };
  try {
    new x509.X509Certificate(bytes);
  } catch {
    return { ok: false, reason: "not-certificate", message: FILE_MESSAGES.notCertificate };
  }
  return { ok: true, pem: toPem(bytes), converted: true, message: FILE_MESSAGES.converted };
}
