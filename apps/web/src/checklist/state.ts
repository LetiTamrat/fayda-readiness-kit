// Checklist progress, saved in this browser only. Same key and format as the prototype.
// Holds only the organisation type and item statuses: no personal data.
import { DEFAULT_ORG_TYPE, type Statuses } from "@fayda-kit/checklist";

export const STORAGE_KEY = "fayda-ready-v1";

export interface ChecklistState {
  type: string;
  st: Statuses;
}

export const initialState = (): ChecklistState => ({ type: DEFAULT_ORG_TYPE, st: {} });

export function loadState(storage: Pick<Storage, "getItem"> | undefined = safeStorage()): ChecklistState {
  try {
    const j = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "null");
    if (j && j.st) return j as ChecklistState;
  } catch {
    // Unreadable or blocked storage: start fresh, as the prototype does.
  }
  return initialState();
}

export function saveState(s: ChecklistState, storage: Pick<Storage, "setItem"> | undefined = safeStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // Private windows or blocked storage: progress just is not remembered.
  }
}

function safeStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** File name for the .txt export, e.g. fayda-readiness-2026-12-08.txt */
export function exportFileName(now = new Date()): string {
  return `fayda-readiness-${now.toISOString().slice(0, 10)}.txt`;
}
