// Shared test setup: sets the crypto provider and reads the throwaway test certificates.
import fs from "node:fs";
import { webcrypto } from "node:crypto";
import * as x509 from "@peculiar/x509";

x509.cryptoProvider.set(webcrypto);

const dir = import.meta.dirname + "/certs/";
if (!fs.existsSync(dir + "leaf_ok.crt")) {
  throw new Error("Test certificates not found. Run `npm run certs` from the repo root first (needs openssl).");
}
export const r = (f) => fs.readFileSync(dir + f, "utf8");
export { x509 };
