import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, INDEPENDENT_LABEL } from "./App";
import { STORAGE_KEY } from "./checklist/state";

beforeEach(() => {
  localStorage.clear();
  window.location.hash = "";
});
afterEach(cleanup);

const count = () => document.getElementById("count")?.textContent;

describe("App", () => {
  it("shows the independent prototype label", () => {
    render(<App />);
    expect(screen.getByTestId("independent-label")).toHaveTextContent(INDEPENDENT_LABEL);
    expect(INDEPENDENT_LABEL).toContain("Not an official FaydaVerse tool.");
  });

  it("shows 18 items for a private company and 15 for a government entity", async () => {
    render(<App />);
    expect(count()).toBe("0 of 18 ready");
    await userEvent.selectOptions(screen.getByLabelText("Your organisation type"), "Judicial Organ");
    expect(count()).toBe("0 of 15 ready");
    expect(screen.getByRole("heading", { name: "Establishment legislation number" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Tax ID" })).toBeNull();
  });

  it("shows the financial institution note only for that type", async () => {
    render(<App />);
    expect(screen.queryByText(/NBE-licensed/)).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText("Your organisation type"), "Financial Institution");
    expect(screen.getByText(/NBE-licensed/)).toBeInTheDocument();
  });

  it("marks items ready, updates the summary and saves progress", async () => {
    render(<App />);
    const insa = within(screen.getByRole("group", { name: "INSA security clearance certificate" }));
    await userEvent.click(insa.getByRole("button", { name: "In progress" }));
    expect(insa.getByRole("button", { name: "In progress" })).toHaveAttribute("aria-pressed", "true");
    expect(document.getElementById("first")).toHaveTextContent("INSA security clearance certificate (in progress)");
    await userEvent.click(insa.getByRole("button", { name: "Ready" }));
    expect(count()).toBe("1 of 18 ready");
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}").st.insa).toBe("yes");
  });

  it("restores saved progress and resets it", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ type: "UN Agencies", st: { name: "yes", email: "yes" } }));
    render(<App />);
    expect(count()).toBe("2 of 18 ready");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(count()).toBe("0 of 18 ready");
    expect(screen.getByText("Checklist cleared.")).toBeInTheDocument();
  });

  it("falls back to a text box when copying is blocked", async () => {
    const user = userEvent.setup();
    render(<App />);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("blocked"));
    await user.click(screen.getByRole("button", { name: "Copy summary" }));
    expect(screen.getByText("Copy the text below.")).toBeInTheDocument();
    expect((screen.getByLabelText("Checklist summary") as HTMLTextAreaElement).value).toMatch(
      /^Fayda onboarding readiness \(Private Company\)\nReady 0 of 18/,
    );
  });

  it("warns straight away when a private key is pasted into a certificate box", async () => {
    window.location.hash = "#certificates";
    render(<App />);
    const leaf = screen.getByLabelText("Partner/Leaf certificate (OV SSL), required");
    await userEvent.click(leaf);
    await userEvent.paste("-----BEGIN PRIVATE KEY-----\nMIIB\n-----END PRIVATE KEY-----");
    expect(screen.getByRole("alert")).toHaveTextContent("This looks like a private key.");
  });
});
