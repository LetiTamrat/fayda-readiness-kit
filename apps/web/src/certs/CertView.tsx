import { useEffect, useRef, useState } from "react";
import { check, type CheckResult } from "@fayda-kit/cert-check";
import { PasteBox } from "./PasteBox";
import { verdictText } from "./verdict";
import { SAMPLE_DV, SAMPLE_INTER, SAMPLE_OK, SAMPLE_ROOT } from "./samples";

type Boxes = { leaf: string; inter: string; root: string };
type BoxId = keyof Boxes;
const EMPTY: Boxes = { leaf: "", inter: "", root: "" };
const ICON = { pass: "✓", warn: "!", fail: "✕" } as const;
const SR = { pass: "Pass: ", warn: "To confirm: ", fail: "Problem: " } as const;

export function CertView({ hidden }: { hidden: boolean }) {
  const [org, setOrg] = useState("");
  const [boxes, setBoxes] = useState<Boxes>(EMPTY);
  const [msgs, setMsgs] = useState<Boxes>(EMPTY);
  const [state, setState] = useState<"idle" | "checking" | CheckResult>("idle");
  const verdictRef = useRef<HTMLDivElement>(null);
  const runId = useRef(0);

  // On narrow screens the verdict is below the boxes, so bring it into view after a check.
  useEffect(() => {
    if (typeof state === "object" && window.matchMedia("(max-width:900px)").matches)
      verdictRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [state]);

  async function run(input = { ...boxes, org }) {
    const id = ++runId.current;
    setState("checking");
    const r = await check(input);
    if (id === runId.current) setState(r);
  }

  function fill(o: string, leaf: string) {
    const next = { leaf, inter: SAMPLE_INTER, root: SAMPLE_ROOT };
    setOrg(o);
    setBoxes(next);
    setMsgs(EMPTY);
    void run({ ...next, org: o });
  }

  function clear() {
    runId.current++;
    setOrg("");
    setBoxes(EMPTY);
    setMsgs(EMPTY);
    setState("idle");
  }

  const box = (id: BoxId, label: string, fileLabel: string) => (
    <PasteBox
      id={id}
      label={label}
      fileLabel={fileLabel}
      value={boxes[id]}
      message={msgs[id]}
      onChange={(v) => setBoxes((b) => ({ ...b, [id]: v }))}
      onMessage={(m) => setMsgs((b) => ({ ...b, [id]: m }))}
    />
  );

  const result = typeof state === "object" ? state : null;
  const v = result && verdictText(result);
  const L = result?.info.leaf;

  return (
    <section className="view band" id="v-certificates" aria-labelledby="t-certificates" hidden={hidden}>
      <div className="grid ce">
        <div>
          <label className="f" htmlFor="org">
            Organisation name, exactly as you will type it in the portal
          </label>
          <input
            type="text"
            id="org"
            autoComplete="organization"
            placeholder="Example Trading PLC"
            value={org}
            onChange={(e) => setOrg(e.target.value)}
          />
          <div className="pastes">
            {box("leaf", "Partner/Leaf certificate (OV SSL) *", "Load .crt / .cer file")}
            {box("inter", "Intermediate certificate (optional)", "Load file")}
            {box("root", "Root CA certificate *", "Load file")}
          </div>
          <div className="actions">
            <button type="button" className="btn" id="run" onClick={() => void run()}>
              Check certificates
            </button>
            <button type="button" className="btn alt" id="s-ok" onClick={() => fill("Example Trading PLC", SAMPLE_OK)}>
              Try sample: valid
            </button>
            <button
              type="button"
              className="btn alt"
              id="s-bad"
              onClick={() => fill("Example Trading P.L.C.", SAMPLE_DV)}
            >
              Try sample: problems
            </button>
            <button type="button" className="btn alt" id="clear" onClick={clear}>
              Clear
            </button>
          </div>
          <p className="note">
            Everything runs in your browser. Nothing is uploaded. Certificates are public, but never paste a private key
            here or anywhere else.
          </p>
        </div>
        <aside className="sum" aria-live="polite">
          <div className="verdict" id="verdict" ref={verdictRef} tabIndex={-1}>
            {state === "idle" && (
              <>
                <div className="num">?</div>
                <p>Paste your certificates and press Check.</p>
                <p className="small">
                  The portal&apos;s own validator only checks the format. This also checks OV type, the exact
                  organisation name, version 3, expiry, key strength and that each certificate is really signed by the
                  next.
                </p>
              </>
            )}
            {state === "checking" && (
              <>
                <div className="num">…</div>
                <p>Checking</p>
              </>
            )}
            {v && (
              <>
                <div className={v.bad ? "num bad" : "num"}>{v.num}</div>
                <p>{v.text}</p>
              </>
            )}
          </div>
          {L && (
            <dl className="facts">
              <dt>Organisation (O)</dt>
              <dd>{L.o || "none"}</dd>
              <dt>Common name</dt>
              <dd>{L.cn || "none"}</dd>
              <dt>Validation type</dt>
              <dd>{L.type}</dd>
              <dt>Valid</dt>
              <dd>
                {L.from} to {L.to}
              </dd>
              <dt>Issued by</dt>
              <dd>{L.issuer}</dd>
            </dl>
          )}
        </aside>
        <div id="results" className="ra">
          {result?.groups.map((g) => (
            <div className="res" key={g.label}>
              <h3>{g.label}</h3>
              {g.items.map(([st, title, detail], n) => (
                <div className="it" key={n} data-status={st}>
                  <span className={`ic ${st}`} aria-hidden="true">
                    {ICON[st]}
                  </span>
                  <div>
                    <b>
                      <span className="sr">{SR[st]}</span>
                      {title}
                    </b>
                    {detail && <span className="d">{detail}</span>}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
