import { useEffect, useState } from "react";
import {
  GROUPS,
  ORG_TYPES,
  STATUS_LABELS,
  STATUS_ORDER,
  itemsFor,
  statusOf,
  summaryText,
  type ItemStatus,
} from "@fayda-kit/checklist";
import { exportFileName, loadState, saveState, type ChecklistState } from "./state";

export function ChecklistView({ hidden }: { hidden: boolean }) {
  const [s, setS] = useState<ChecklistState>(() => loadState());
  const [msg, setMsg] = useState("");
  const [copyText, setCopyText] = useState<string | null>(null);
  useEffect(() => saveState(s), [s]);

  const its = itemsFor(s.type);
  const ready = its.filter((i) => s.st[i.id] === "yes");
  const n = its.length;
  const first = its.filter((i) => i.longLead && s.st[i.id] !== "yes");
  const rest = its.filter((i) => !i.longLead && s.st[i.id] !== "yes");
  const note = ORG_TYPES.find((t) => t.label === s.type)?.note;

  const setStatus = (id: string, v: ItemStatus) => setS((p) => ({ ...p, st: { ...p.st, [id]: v } }));

  async function copy() {
    const t = summaryText(s.type, s.st);
    try {
      await navigator.clipboard.writeText(t);
      setMsg("Summary copied.");
      setCopyText(null);
    } catch {
      setCopyText(t);
      setMsg("Copy the text below.");
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([summaryText(s.type, s.st)], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFileName();
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg("Summary saved as a text file.");
  }

  return (
    <section className="view band" id="v-checklist" aria-labelledby="t-checklist" hidden={hidden}>
      <p className="printonly small">
        Printed {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.
        Organisation type: {s.type}.
      </p>
      <div className="grid cl">
        <div>
          <label className="f noprint" htmlFor="otype">
            Your organisation type
          </label>
          <select
            id="otype"
            className="noprint"
            value={s.type}
            onChange={(e) => setS((p) => ({ ...p, type: e.target.value }))}
          >
            <optgroup label="Government entity">
              {ORG_TYPES.filter((t) => t.kind === "gov").map((t) => (
                <option key={t.label}>{t.label}</option>
              ))}
            </optgroup>
            <optgroup label="Non-government entity">
              {ORG_TYPES.filter((t) => t.kind === "ngo").map((t) => (
                <option key={t.label}>{t.label}</option>
              ))}
            </optgroup>
          </select>
          {note && <p className="note">{note}</p>}
          <div id="list">
            {GROUPS.map((g) => {
              const rows = its.filter((i) => i.group === g.id);
              if (!rows.length) return null;
              return (
                <div className="grp" key={g.id}>
                  <h2>{g.title}</h2>
                  {rows.map((i) => {
                    const v = statusOf(s.st, i.id);
                    return (
                      <div className="row" key={i.id} data-item={i.id}>
                        <div>
                          <h3>
                            {i.title}
                            {i.longLead && <span className="lead">Long lead time</span>}
                          </h3>
                          {i.detail && (
                            <p>
                              {i.detail}
                              {i.link && (
                                <>
                                  {" "}
                                  <a href={i.link.href}>{i.link.label}</a>
                                </>
                              )}
                            </p>
                          )}
                        </div>
                        <div className="seg" role="group" aria-label={i.title}>
                          {STATUS_ORDER.map((k) => (
                            <button
                              type="button"
                              key={k}
                              data-v={k}
                              aria-pressed={v === k}
                              onClick={() => setStatus(i.id, k)}
                            >
                              {STATUS_LABELS[k]}
                            </button>
                          ))}
                        </div>
                        <span className="pstatus">{STATUS_LABELS[v]}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
          <div className="after">
            <h2>After you submit</h2>
            <ol>
              <li>
                The portal checks the full certificate chain and expiry only after you submit. Run the pre-check first
                to avoid a rejected request.
              </li>
              <li>Chat with the FaydaVerse technical team opens once your partner profile is set up.</li>
              <li>Your OIDC client details appear only after the full onboarding is complete.</li>
              <li>
                Support requests through the portal form get a reply within 24 to 48 hours. Email: api_support@id.et.
                Phone: +251 113 720 006 (Monday to Friday, 8:30 to 17:30).
              </li>
            </ol>
          </div>
        </div>
        <aside className="sum" aria-live="polite">
          <div className="num" id="count">
            {ready.length}
            <small>/{n}</small>
          </div>
          <div className="bar">
            <i id="barfill" style={{ width: `${(ready.length / n) * 100}%` }} />
          </div>
          <div className="small" id="countlbl">
            {ready.length === n ? "Everything is ready. You can register." : "items ready"}
          </div>
          <h3>Start these first</h3>
          <ul id="first">
            {first.length ? (
              first.map((i) => (
                <li key={i.id}>
                  {i.title}
                  {s.st[i.id] === "prog" ? " (in progress)" : ""}
                </li>
              ))
            ) : (
              <li>Long-lead items are ready.</li>
            )}
          </ul>
          <h3>Still to do</h3>
          <p className="small" id="todo" style={{ margin: 0 }}>
            {rest.length ? rest.map((i) => i.title).join(" · ") : "Nothing else."}
          </p>
          <div className="btnrow noprint">
            <button type="button" className="btn" id="copy" onClick={copy}>
              Copy summary
            </button>
            <button type="button" className="btn alt" id="download" onClick={download}>
              Download as .txt
            </button>
            <button type="button" className="btn alt" id="print" onClick={() => window.print()}>
              Print checklist
            </button>
            <button
              type="button"
              className="btn alt"
              id="reset"
              onClick={() => {
                setS((p) => ({ ...p, st: {} }));
                setMsg("Checklist cleared.");
              }}
            >
              Reset
            </button>
          </div>
          <p className="small noprint" id="copymsg" role="status">
            {msg}
          </p>
          {copyText !== null && (
            <textarea
              className="copybox noprint"
              readOnly
              value={copyText}
              aria-label="Checklist summary"
              ref={(el) => el?.select()}
            />
          )}
        </aside>
      </div>
    </section>
  );
}
