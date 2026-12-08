import { useSyncExternalStore } from "react";

export type View = "checklist" | "certificates";

/** Same rule as the prototype: #certificates shows the pre-check, anything else the checklist. */
export function viewFromHash(hash: string): View {
  return hash === "#certificates" ? "certificates" : "checklist";
}

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function useView(): View {
  return useSyncExternalStore(subscribe, () => viewFromHash(window.location.hash));
}
