import { useId } from "react";
import { findPrivateKey, readCertificateFile } from "@fayda-kit/cert-check";

export const KEY_IN_BOX_WARNING =
  "This looks like a private key. Delete it from this box now. Never paste or share private keys, here or anywhere else.";

interface Props {
  id: "leaf" | "inter" | "root";
  label: string;
  fileLabel: string;
  value: string;
  message: string;
  onChange: (value: string) => void;
  onMessage: (message: string) => void;
}

export function PasteBox({ id, label, fileLabel, value, message, onChange, onMessage }: Props) {
  const msgId = useId();
  const keyWarning = findPrivateKey(value) ? KEY_IN_BOX_WARNING : "";
  const shown = keyWarning || message;

  async function load(input: HTMLInputElement) {
    const f = input.files?.[0];
    input.value = "";
    if (!f) return;
    // Read on this device only. Nothing is uploaded.
    const res = readCertificateFile(new Uint8Array(await f.arrayBuffer()));
    if (res.ok) onChange(res.pem);
    onMessage(res.message);
  }

  return (
    <div className="paste">
      <div className="top">
        <label className="f" htmlFor={id}>
          {label}
        </label>
        <label className="filebtn">
          {fileLabel}
          <input type="file" accept=".crt,.cer,.pem,.der" data-for={id} onChange={(e) => load(e.currentTarget)} />
        </label>
      </div>
      <textarea
        className="pem"
        id={id}
        spellCheck={false}
        placeholder="-----BEGIN CERTIFICATE-----"
        value={value}
        aria-describedby={shown ? msgId : undefined}
        onChange={(e) => {
          onChange(e.target.value);
          onMessage("");
        }}
      />
      <div
        className={keyWarning ? "conv alert" : "conv"}
        id={msgId}
        data-testid={`conv-${id}`}
        role={keyWarning ? "alert" : undefined}
      >
        {shown}
      </div>
    </div>
  );
}
