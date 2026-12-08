import { useView } from "./route";
import { ChecklistView } from "./checklist/ChecklistView";
import { CertView } from "./certs/CertView";

export const INDEPENDENT_LABEL =
  "Independent prototype for the KAMA 2026 challenge FaydaVerse 02. Not an official FaydaVerse tool. Requirements taken from the FaydaPartners registration form on 8 December 2026.";

export function App() {
  const view = useView();
  const tab = (id: "checklist" | "certificates", label: string) => (
    <a href={`#${id}`} id={`t-${id}`} aria-current={view === id ? "page" : undefined}>
      {label}
    </a>
  );
  return (
    <>
      <header className="band">
        <h1>Fayda partner readiness kit</h1>
        <p>
          Check every document and certificate before you register on the FaydaPartners portal, so your request is
          complete the first time.
        </p>
        <p className="small" data-testid="independent-label">
          {INDEPENDENT_LABEL}
        </p>
        <nav className="tabs" aria-label="Sections">
          {tab("checklist", "1. Readiness checklist")}
          {tab("certificates", "2. Certificate pre-check")}
        </nav>
      </header>
      <main>
        {/* Both views stay mounted, as in the prototype, so pasted certificates survive switching tabs. */}
        <ChecklistView hidden={view !== "checklist"} />
        <CertView hidden={view !== "certificates"} />
      </main>
    </>
  );
}
