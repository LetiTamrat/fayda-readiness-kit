import { useEffect, useRef, useState } from "react";
import { check, type CheckItem, type CheckResult } from "@fayda-kit/cert-check";
import { PasteBox } from "./PasteBox";
import { verdictText } from "./verdict";
import { SAMPLE_DV, SAMPLE_INTER, SAMPLE_OK, SAMPLE_ROOT } from "./samples";

type Boxes = { leaf: string; inter: string; root: string };
type BoxId = keyof Boxes;
const EMPTY: Boxes = { leaf: "", inter: "", root: "" };
const ICON = { pass: "✓", warn: "!", fail: "✕" } as const;
const SR = { pass: "Pass: ", warn: "To confirm: ", fail: "Problem: " } as const;

interface Row {
  group: string;
  item: CheckItem;
}

function ResultItem({ group, item: [st, title, detail], showGroup }: Row & { showGroup: boolean }) {
  return (
    <div className="it" data-status={st}>
      <span className={`ic ${st}`} aria-hidden="true">
        {ICON[st]}
      </span>
      <div>
        {showGroup && <span className="where">{group}</span>}
        <b>
          <span className="sr">{SR[st]}</span>
          {title}
        </b>
        {detail && <span className="d">{detail}</span>}
      </div>
    </div>
  );
}

function Results({ result }: { result: CheckResult }) {
  const rows: Row[] = result.groups.flatMap((g) => g.items.map((item) => ({ group: g.label, item })));
  const fails = rows.filter((r) => r.item[0] === "fail");
  const warns = rows.filter((r) => r.item[0] === "warn");
  const passGroups = result.groups
    .map((g) => ({ label: g.label, items: g.items.filter((i) => i[0] === "pass") }))
    .filter((g) => g.items.length);
  const passCount = passGroups.reduce((n, g) => n + g.items.length, 0);
  return (
    <>
      {fails.length > 0 && (
        <section className="card res" data-kind="fail">
          <h3>Problems to fix ({fails.length})</h3>
          {fails.map((r, n) => (
            <ResultItem key={n} {...r} showGroup />
          ))}
        </section>
      )}
      {warns.length > 0 && (
        <section className="card res" data-kind="warn">
          <h3>To confirm ({warns.length})</h3>
          {warns.map((r, n) => (
            <ResultItem key={n} {...r} showGroup />
          ))}
        </section>
      )}
      {passCount > 0 && (
        <details className="card res" data-kind="pass" open={fails.length + warns.length === 0}>
          <summary>
            {passCount} {passCount === 1 ? "check" : "checks"} passed
          </summary>
          {passGroups.map((g) => (
            <div key={g.label}>
              <h4>{g.label}</h4>
              {g.items.map((item, n) => (
                <ResultItem key={n} group={g.label} item={item} showGroup={false} />
              ))}
            </div>
          ))}
        </details>
      )}
    </>
  );
}

export function CertView({ hidden }: { hidden: boolean }) {
  const [org, setOrg] = useState("");
  const [boxes, setBoxes] = useState<Boxes>(EMPTY);
  const [msgs, setMsgs] = useState<Boxes>(EMPTY);
  const [state, setState] = useState<"idle" | "checking" | CheckResult>("idle");
  const verdictRef = useRef<HTMLDivElement>(null);
  const runId = useRef(0);

  // On narrow screens the result card is below the boxes, so bring it into view after a check.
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

  const box = (id: BoxId, label: string) => (
    <PasteBox
      id={id}
      label={label}
      fileLabel="Load file"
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
    <section className="view wrap" id="v-certificates" aria-labelledby="t-certificates" hidden={hidden}>
      <div className="grid ce">
        <div className="card">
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
            {box("leaf", "Partner/Leaf certificate (OV SSL), required")}
            {box("inter", "Intermediate certificate, optional")}
            {box("root", "Root CA certificate, required")}
          </div>
          <div className="actions">
            <button type="button" className="btn" id="run" onClick={() => void run()}>
              Check certificates
            </button>
            <button
              type="button"
              className="btn secondary"
              id="s-ok"
              onClick={() => fill("Example Trading PLC", SAMPLE_OK)}
            >
              Try sample: valid
            </button>
            <button
              type="button"
              className="btn secondary"
              id="s-bad"
              onClick={() => fill("Example Trading P.L.C.", SAMPLE_DV)}
            >
              Try sample: problems
            </button>
            <button type="button" className="btn quiet" id="clear" onClick={clear}>
              Clear
            </button>
          </div>
          <p className="privacy">
            Everything runs in your browser. Nothing is uploaded. Certificates are public, but never paste a private key
            here or anywhere else.
          </p>
        </div>

        <aside className="side stack" aria-live="polite">
          <div className={`card verdict${v ? ` tone-${v.tone}` : ""}`} id="verdict" ref={verdictRef} tabIndex={-1}>
            {state === "idle" && (
              <>
                <p className="vhead">
                  <span className="num">?</span>Paste your certificates and press Check.
                </p>
                <p className="muted">
                  The portal&apos;s own validator only checks the format. This also checks OV type, the exact
                  organisation name, version 3, expiry, key strength and that each certificate is really signed by the
                  next.
                </p>
              </>
            )}
            {state === "checking" && (
              <p className="vhead">
                <span className="num">…</span>Checking
              </p>
            )}
            {v && (
              <p className="vhead">
                <span className={v.tone === "bad" ? "num bad" : "num"}>{v.num}</span>
                {v.text}
              </p>
            )}
          </div>
          {L && (
            <div className="card facts-card">
              <h2>Partner certificate</h2>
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
            </div>
          )}
        </aside>

        <div id="results" className="ra">
          {result && <Results result={result} />}
        </div>
      </div>
    </section>
  );
}
