// Spotting private keys pasted or loaded by mistake (CLAUDE.md hard rule 4: refuse and warn).
// Detection only. Key material is never stored, logged or sent anywhere.

export type PrivateKeyKind = "pem" | "jwk";

const PEM_KEY = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/;

function isPrivateJwk(v: unknown): boolean {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  if (typeof o.kty === "string" && typeof o.d === "string") return true;
  return Array.isArray(o.keys) && o.keys.some(isPrivateJwk);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function decodeBase64(text: string): string | undefined {
  const s = text.replace(/\s+/g, "");
  if (s.length < 40 || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(s)) return undefined;
  try {
    return atob(
      s
        .replace(/-/g, "+")
        .replace(/_/g, "/")
        .replace(/=+$/, "")
        .padEnd(Math.ceil(s.length / 4) * 4, "="),
    );
  } catch {
    return undefined;
  }
}

/**
 * Whether the text contains a private key: a PEM private key block (any type, encrypted or not),
 * a private JWK in JSON, or a base64-encoded private JWK (the form FaydaVerse issues client keys in).
 */
export function findPrivateKey(text: string): PrivateKeyKind | null {
  const t = (text || "").trim();
  if (!t) return null;
  if (PEM_KEY.test(t)) return "pem";
  if (t.startsWith("{") && isPrivateJwk(parseJson(t))) return "jwk";
  const decoded = decodeBase64(t);
  if (decoded && decoded.trimStart().startsWith("{") && isPrivateJwk(parseJson(decoded))) return "jwk";
  return null;
}
