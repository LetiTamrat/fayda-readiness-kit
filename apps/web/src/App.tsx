import { useView, type View } from "./route";
import { ChecklistView } from "./checklist/ChecklistView";
import { CertView } from "./certs/CertView";

export const INDEPENDENT_LABEL =
  "Independent prototype for the KAMA 2026 challenge FaydaVerse 02. Not an official FaydaVerse tool. Requirements taken from the FaydaPartners registration form on 8 December 2026.";

const STEPS: { id: View; n: number; label: string }[] = [
  { id: "checklist", n: 1, label: "Get ready" },
  { id: "certificates", n: 2, label: "Check certificates" },
];

export function App() {
  const view = useView();
  return (
    <>
      <header className="top">
        <div className="wrap">
          <p className="notice" data-testid="independent-label">
            {INDEPENDENT_LABEL}
          </p>
          <h1>Fayda partner readiness kit</h1>
          <p className="lede">
            Check every document and certificate before you register on the FaydaPartners portal, so your request is
            complete the first time.
          </p>
          <nav className="steps" aria-label="Steps">
            {STEPS.map((s) => (
              <a key={s.id} href={`#${s.id}`} id={`t-${s.id}`} aria-current={view === s.id ? "page" : undefined}>
                <span className="stepnum" aria-hidden="true">
                  {s.n}
                </span>
                <span>
                  <span className="sr">Step {s.n}: </span>
                  {s.label}
                </span>
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main>
        {/* Both views stay mounted, so pasted certificates survive switching steps. */}
        <ChecklistView hidden={view !== "checklist"} />
        <CertView hidden={view !== "certificates"} />
      </main>
    </>
  );
}
