// Progress on the checklist, and the plain-text summary used by "Copy summary" and the .txt export.
import { itemsFor } from "./items.js";

export type ItemStatus = "no" | "prog" | "yes";
export type Statuses = Partial<Record<string, ItemStatus>>;

export const STATUS_LABELS: Record<ItemStatus, string> = { no: "Not started", prog: "In progress", yes: "Ready" };
export const STATUS_ORDER: readonly ItemStatus[] = ["no", "prog", "yes"];

export function statusOf(st: Statuses, id: string): ItemStatus {
  return st[id] ?? "no";
}

/** Plain-text summary, exactly as the prototype's "Copy summary" produces it. */
export function summaryText(orgType: string, st: Statuses): string {
  const its = itemsFor(orgType);
  const by = (k: ItemStatus) =>
    its
      .filter((i) => statusOf(st, i.id) === k)
      .map((i) => "- " + i.title)
      .join("\n") || "- none";
  const ready = its.filter((i) => st[i.id] === "yes").length;
  return `Fayda onboarding readiness (${orgType})\nReady ${ready} of ${its.length}\n\nReady:\n${by("yes")}\n\nIn progress:\n${by("prog")}\n\nNot started:\n${by("no")}`;
}
