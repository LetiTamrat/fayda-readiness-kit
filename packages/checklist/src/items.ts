// Readiness checklist for the FaydaPartners registration form, as typed data.
// Source: the FaydaPartners registration form, checked on 8 December 2026 (see "Verified facts" in CLAUDE.md).
// If the portal changes, update CLAUDE.md first, then this file.

/** Which kind of organisation an item applies to. */
export type Kind = "gov" | "ngo";
export type AppliesTo = Kind | "all";

export type GroupId = "organisation" | "contacts" | "documents" | "certificates" | "integration";

export interface ChecklistGroup {
  id: GroupId;
  title: string;
}

export interface ChecklistItem {
  /** Stable id. Saved progress is keyed by this, so never rename one. */
  id: string;
  group: GroupId;
  title: string;
  detail?: string;
  appliesTo: AppliesTo;
  /**
   * Items that usually take longest to get, so should be started first.
   * This is our own judgement, not a FaydaVerse figure. Actual lead times are to be confirmed.
   */
  longLead: boolean;
  /** Optional in-app link shown after the detail text. */
  link?: { href: string; label: string };
}

export interface OrgType {
  /** Label as shown in the app. */
  label: string;
  kind: Kind;
  /** Extra guidance shown when this type is chosen. */
  note?: string;
}

export const GROUPS: readonly ChecklistGroup[] = [
  { id: "organisation", title: "Organisation details" },
  { id: "contacts", title: "Contacts" },
  { id: "documents", title: "Documents (PDF, max 10 MB each)" },
  { id: "certificates", title: "Security certificates" },
  { id: "integration", title: "Integration settings" },
];

// Step 1 of the portal's registration form. The portal's full label for "Private Company" is
// "Private Company (other than financial institution)".
export const ORG_TYPES: readonly OrgType[] = [
  { label: "Executive Organ", kind: "gov" },
  { label: "State Owned Enterprise", kind: "gov" },
  { label: "Judicial Organ", kind: "gov" },
  { label: "Democratic Institution", kind: "gov" },
  { label: "Civil Society Organization", kind: "ngo" },
  { label: "Private Company", kind: "ngo" },
  {
    label: "Financial Institution",
    kind: "ngo",
    // Not yet confirmed with FaydaVerse.
    note: "Fayda's integration page first asks whether you are an NBE-licensed financial institution. Confirm with FaydaVerse whether that changes your path.",
  },
  { label: "UN Agencies", kind: "ngo" },
];

export const DEFAULT_ORG_TYPE = "Private Company";

export const ITEMS: readonly ChecklistItem[] = [
  {
    id: "name",
    group: "organisation",
    title: "Exact legal organisation name",
    detail: "Must match the Organisation (O) field in your SSL certificate character for character.",
    appliesTo: "all",
    longLead: false,
  },
  { id: "email", group: "organisation", title: "Organisation email", appliesTo: "all", longLead: false },
  { id: "regno", group: "organisation", title: "Registration number", appliesTo: "ngo", longLead: false },
  { id: "tin", group: "organisation", title: "Tax ID", appliesTo: "ngo", longLead: false },
  { id: "legis", group: "organisation", title: "Establishment legislation number", appliesTo: "gov", longLead: false },
  { id: "desc", group: "organisation", title: "Organisation description", appliesTo: "all", longLead: false },
  {
    id: "usecase",
    group: "organisation",
    title: "Use case for the Fayda system",
    detail: "A short, clear description of why and how you will verify people's identities.",
    appliesTo: "all",
    longLead: false,
  },
  {
    id: "addr",
    group: "organisation",
    title: "Organisation address, city and state",
    appliesTo: "all",
    longLead: false,
  },
  { id: "legal", group: "contacts", title: "Legal contact person: name and phone", appliesTo: "all", longLead: false },
  {
    id: "tech",
    group: "contacts",
    title: "Technical contact person: name, phone and email",
    appliesTo: "all",
    longLead: false,
  },
  { id: "cr", group: "documents", title: "Commercial registration", appliesTo: "ngo", longLead: false },
  { id: "bl", group: "documents", title: "Business licence", appliesTo: "ngo", longLead: false },
  {
    id: "insa",
    group: "documents",
    title: "INSA security clearance certificate",
    detail: "Issued by INSA. Required for both government and non-government entities.",
    appliesTo: "all",
    longLead: true,
  },
  {
    id: "ov",
    group: "certificates",
    title: "OV SSL certificate from a trusted certificate authority",
    detail: "Organisation Validated, X.509 version 3, PEM text (.crt or .cer). A DV certificate is not enough.",
    appliesTo: "all",
    longLead: true,
  },
  {
    id: "chain",
    group: "certificates",
    title: "Root CA certificate, and intermediate if there is one",
    detail: "Ask your certificate authority for the full chain in PEM format.",
    appliesTo: "all",
    longLead: false,
  },
  {
    id: "pre",
    group: "certificates",
    title: "Certificates pass the pre-check",
    detail: "Use step 2 to test the whole chain before you submit.",
    appliesTo: "all",
    longLead: false,
    link: { href: "#certificates", label: "Open the pre-check" },
  },
  {
    id: "redir",
    group: "integration",
    title: "Redirect URL(s)",
    detail: "Your app's callback address after login. Separate several with commas.",
    appliesTo: "all",
    longLead: false,
  },
  {
    id: "logo",
    group: "integration",
    title: "Public logo URL",
    detail: "A direct link to the image file itself, not to a web page.",
    appliesTo: "all",
    longLead: false,
  },
  {
    id: "sandbox",
    group: "integration",
    title: "Test login done in the sandbox",
    detail: "The portal's Documentation page has test credentials and test Fayda numbers for this.",
    appliesTo: "all",
    longLead: false,
  },
];

/** Whether an organisation type is government or non-government. Unknown labels count as non-government, as in the prototype. */
export function kindOf(orgType: string): Kind {
  return ORG_TYPES.find((t) => t.label === orgType)?.kind === "gov" ? "gov" : "ngo";
}

/** The checklist items that apply to an organisation type, in display order. */
export function itemsFor(orgType: string): ChecklistItem[] {
  const kind = kindOf(orgType);
  return ITEMS.filter((i) => i.appliesTo === "all" || i.appliesTo === kind);
}
