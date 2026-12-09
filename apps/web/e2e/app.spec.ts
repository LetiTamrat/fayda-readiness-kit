// End-to-end tests of every prototype feature, run at 390px and 1280px (see playwright.config.ts).
import { expect, test, type Page } from "@playwright/test";
import { generateKeyPairSync } from "node:crypto";
import { SAMPLE_OK } from "../src/certs/samples";

const ORIGIN = "http://localhost:4173";
const count = (page: Page) => page.locator("#count");
const group = (page: Page, name: string) => page.getByRole("group", { name, exact: true });
const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 600;

/** Records every request the page makes, and fails any that would leave this site. */
async function watchNetwork(page: Page) {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.route("**/*", (route) =>
    route.request().url().startsWith(ORIGIN) ? route.continue() : route.abort("blockedbyclient"),
  );
  return requests;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test.describe("page", () => {
  test("shows the independent prototype label and title", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fayda partner readiness kit");
    await expect(page.getByTestId("independent-label")).toContainText(
      "Independent prototype for the KAMA 2026 challenge FaydaVerse 02. Not an official FaydaVerse tool.",
    );
    await expect(page).toHaveTitle("Fayda Partner Readiness Kit");
  });

  test("tabs switch views by link and mark the current one", async ({ page }) => {
    await expect(page.locator("#t-checklist")).toHaveAttribute("aria-current", "page");
    await expect(page.locator("#v-certificates")).toBeHidden();
    await page.locator("#t-certificates").click();
    await expect(page).toHaveURL(/#certificates$/);
    await expect(page.locator("#t-certificates")).toHaveAttribute("aria-current", "page");
    await expect(page.locator("#t-checklist")).not.toHaveAttribute("aria-current");
    await expect(page.locator("#v-checklist")).toBeHidden();
    await page.goBack();
    await expect(page.locator("#v-checklist")).toBeVisible();
  });

  test("makes no requests to any other site", async ({ page }) => {
    const requests = await watchNetwork(page);
    await page.reload();
    await page.locator("#t-certificates").click();
    await page.locator("#s-ok").click();
    await expect(page.locator("#verdict .num")).toHaveText("✓");
    expect(requests.length).toBeGreaterThan(0);
    expect(requests.filter((u) => !u.startsWith(ORIGIN))).toEqual([]);
  });

  test("has no horizontal scroll on either tab", async ({ page }) => {
    const noScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(await noScroll()).toBe(true);
    await page.locator("#t-certificates").click();
    await page.locator("#s-bad").click();
    await expect(page.locator("#results .res").first()).toBeVisible();
    expect(await noScroll()).toBe(true);
  });

  test("every tap target is at least 44px", async ({ page }) => {
    const small = async () =>
      page.evaluate(() =>
        [
          ...document.querySelectorAll<HTMLElement>(
            "a, button, select, input[type=text], textarea, label.filebtn, summary",
          ),
        ]
          .filter((el) => el.offsetParent !== null && !el.closest("p, li")) // inline links in sentences are exempt
          .map((el) => ({ el: el.id || el.textContent?.trim().slice(0, 30), r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.height < 44 || r.width < 44)
          .map(({ el, r }) => `${el} ${Math.round(r.width)}x${Math.round(r.height)}`),
      );
    expect(await small()).toEqual([]);
    await page.locator("#t-certificates").click();
    expect(await small()).toEqual([]);
  });

  test("works with the keyboard alone", async ({ page }) => {
    // Tab to the first status control and set it with the keyboard.
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      if (await page.evaluate(() => document.activeElement?.getAttribute("data-v") === "yes")) break;
    }
    const focused = page.locator(":focus");
    await expect(focused).toHaveAccessibleName("Ready");
    expect(await focused.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
    await page.keyboard.press("Enter");
    await expect(count(page)).toHaveText("1 of 18 ready");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Space");
    await expect(
      group(page, "Exact legal organisation name").getByRole("button", { name: "In progress" }),
    ).toHaveAttribute("aria-pressed", "true");
    // Tab to the pre-check tab link and open it.
    await page.locator("#t-checklist").focus();
    await page.keyboard.press("Tab");
    await expect(page.locator("#t-certificates")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#v-certificates")).toBeVisible();
    await page.locator("#s-ok").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#verdict .num")).toHaveText("✓");
  });

  test("dark mode uses the dark background", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(21, 20, 18)");
  });

  test("uses the self-hosted Archivo font", async ({ page }) => {
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check('800 48px "Archivo Variable"'))).toBe(true);
  });
});

test.describe("readiness checklist", () => {
  test("defaults to Private Company with 18 items and long-lead badges", async ({ page }) => {
    await expect(page.getByLabel("Your organisation type")).toHaveValue("Private Company");
    await expect(count(page)).toHaveText("0 of 18 ready");
    await expect(page.locator(".row")).toHaveCount(18);
    await expect(page.locator(".lead")).toHaveCount(2);
    await expect(page.locator("#first li")).toHaveText([
      "INSA security clearance certificate",
      "OV SSL certificate from a trusted certificate authority",
    ]);
    await expect(page.locator("#countlbl")).toHaveText("18 still to do.");
  });

  test("government types get 15 items with the legislation number", async ({ page }) => {
    await page.getByLabel("Your organisation type").selectOption("State Owned Enterprise");
    await expect(count(page)).toHaveText("0 of 15 ready");
    await expect(page.getByRole("heading", { name: "Establishment legislation number" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Commercial registration" })).toHaveCount(0);
  });

  test("financial institutions see the NBE note", async ({ page }) => {
    await expect(page.locator(".callout", { hasText: "NBE-licensed" })).toHaveCount(0);
    await page.getByLabel("Your organisation type").selectOption("Financial Institution");
    await expect(page.locator(".callout", { hasText: "NBE-licensed" })).toBeVisible();
  });

  test("status buttons update the count, bar, lists, and survive a reload", async ({ page }) => {
    await group(page, "INSA security clearance certificate").getByRole("button", { name: "In progress" }).click();
    await expect(page.locator("#first li").first()).toHaveText("INSA security clearance certificate (in progress)");
    await group(page, "Organisation email").getByRole("button", { name: "Ready" }).click();
    await expect(count(page)).toHaveText("1 of 18 ready");
    await expect(page.locator("#todo")).not.toContainText("Organisation email");
    expect(parseFloat(await page.locator("#barfill").evaluate((el) => (el as HTMLElement).style.width))).toBeCloseTo(
      (1 / 18) * 100,
      3,
    );
    await page.reload();
    await expect(count(page)).toHaveText("1 of 18 ready");
    await expect(
      group(page, "INSA security clearance certificate").getByRole("button", { name: "In progress" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("all ready shows the register message", async ({ page }) => {
    for (const b of await page.locator('.seg button[data-v="yes"]').all()) await b.click();
    await expect(count(page)).toHaveText("18 of 18 ready");
    await expect(page.locator("#countlbl")).toHaveText("Everything is ready. You can register.");
    await expect(page.locator("#first")).toHaveText("Long-lead items are ready.");
    await expect(page.locator("#todo")).toHaveText("Nothing else.");
  });

  test("reset clears progress", async ({ page }) => {
    await group(page, "Tax ID").getByRole("button", { name: "Ready" }).click();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(count(page)).toHaveText("0 of 18 ready");
    await expect(page.locator("#copymsg")).toHaveText("Checklist cleared.");
  });

  test("copy summary puts the summary on the clipboard", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: ORIGIN });
    await group(page, "Tax ID").getByRole("button", { name: "Ready" }).click();
    await page.getByRole("button", { name: "Copy summary" }).click();
    await expect(page.locator("#copymsg")).toHaveText("Summary copied.");
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toMatch(/^Fayda onboarding readiness \(Private Company\)\nReady 1 of 18\n\nReady:\n- Tax ID\n/);
  });

  test("download saves the same summary as a .txt file", async ({ page }) => {
    await group(page, "Tax ID").getByRole("button", { name: "Ready" }).click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download as .txt" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^fayda-readiness-\d{4}-\d{2}-\d{2}\.txt$/);
    const fs = await import("node:fs/promises");
    const text = await fs.readFile(await download.path(), "utf8");
    expect(text).toMatch(/^Fayda onboarding readiness \(Private Company\)\nReady 1 of 18\n\nReady:\n- Tax ID\n/);
  });

  test("print view shows statuses as words and hides controls", async ({ page }) => {
    await group(page, "Tax ID").getByRole("button", { name: "Ready" }).click();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("nav.steps")).toBeHidden();
    await expect(page.locator(".seg").first()).toBeHidden();
    await expect(page.locator("#copy")).toBeHidden();
    await expect(page.locator('.row[data-item="tin"] .pstatus')).toHaveText("Ready");
    await expect(page.locator('.row[data-item="name"] .pstatus')).toHaveText("Not started");
    await expect(page.locator(".printonly")).toContainText("Organisation type: Private Company.");
    await expect(page.getByTestId("independent-label")).toBeVisible();
  });

  test("the pre-check link opens tab 2", async ({ page }) => {
    await page.getByRole("link", { name: "Open the pre-check" }).click();
    await expect(page.locator("#v-certificates")).toBeVisible();
  });
});

test.describe("certificate pre-check", () => {
  test.beforeEach(async ({ page }) => {
    await page.locator("#t-certificates").click();
  });

  test("starts with the question mark and explanation", async ({ page }) => {
    await expect(page.locator("#verdict .num")).toHaveText("?");
    await expect(page.locator("#verdict")).toContainText("Paste your certificates and press Check.");
  });

  test("valid sample passes and shows the certificate facts", async ({ page }) => {
    await page.getByRole("button", { name: "Try sample: valid" }).click();
    await expect(page.locator("#verdict .num")).toHaveText("✓");
    await expect(page.locator("#verdict")).toContainText("Ready to submit. Every check passed.");
    await expect(page.locator("#org")).toHaveValue("Example Trading PLC");
    await expect(page.locator("dl.facts")).toContainText("Example Trading PLC");
    await expect(page.locator("dl.facts")).toContainText("OV");
    await expect(page.locator('#results .res[data-kind="pass"] summary')).toHaveText("14 checks passed");
    await expect(page.locator('#results .res[data-kind="pass"]')).toHaveAttribute("open");
    await expect(page.locator("#results .res h4")).toHaveText(["Partner/Leaf", "Intermediate", "Root CA", "Chain"]);
    await expect(page.locator('#results .it[data-status="fail"]')).toHaveCount(0);
  });

  test("problems sample shows red problems with fixes", async ({ page }) => {
    await page.getByRole("button", { name: "Try sample: problems" }).click();
    const num = page.locator("#verdict .num");
    await expect(num).toHaveClass(/bad/);
    await expect(page.locator("#verdict")).toHaveClass(/tone-bad/);
    expect(await num.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(179, 38, 30)");
    await expect(page.locator('#results .res[data-kind="fail"] h3')).toHaveText(/^Problems to fix \(\d+\)$/);
    await expect(page.locator('#results .res[data-kind="pass"]')).not.toHaveAttribute("open");
    await expect(page.locator("#verdict")).toContainText("to fix before you submit");
    await expect(page.locator("#results")).toContainText("Domain Validated (DV) only");
    await expect(page.locator("#results")).toContainText("buy an OV certificate");
    await expect(page.locator('#results .it[data-status="fail"] .ic')).not.toHaveCount(0);
    await expect(page.locator('#results .it[data-status="fail"] .sr').first()).toHaveText("Problem:");
  });

  test("on a phone the verdict scrolls into view after a check", async ({ page }) => {
    test.skip(!isPhone(page), "phone layout only");
    await page.getByRole("button", { name: "Try sample: valid" }).click();
    await expect(page.locator("#verdict")).toBeInViewport();
  });

  test("checking pasted text, with a missing root", async ({ page }) => {
    await page.locator("#leaf").fill(SAMPLE_OK);
    await page.locator("#org").fill("Example Trading PLC");
    await page.getByRole("button", { name: "Check certificates" }).click();
    await expect(page.locator("#results")).toContainText("Paste the Root CA certificate. It is required.");
  });

  test("clear empties everything", async ({ page }) => {
    await page.getByRole("button", { name: "Try sample: valid" }).click();
    await page.getByRole("button", { name: "Clear" }).click();
    for (const id of ["#org", "#leaf", "#inter", "#root"]) await expect(page.locator(id)).toHaveValue("");
    await expect(page.locator("#verdict .num")).toHaveText("?");
    await expect(page.locator("#results")).toBeEmpty();
    await expect(page.locator("dl.facts")).toHaveCount(0);
  });

  test("pasted certificates survive switching tabs", async ({ page }) => {
    await page.locator("#leaf").fill(SAMPLE_OK);
    await page.locator("#t-checklist").click();
    await page.locator("#t-certificates").click();
    await expect(page.locator("#leaf")).toHaveValue(SAMPLE_OK);
  });

  test("loads a PEM file as it is", async ({ page }) => {
    await page
      .locator('input[data-for="leaf"]')
      .setInputFiles({ name: "leaf.crt", mimeType: "application/x-x509-ca-cert", buffer: Buffer.from(SAMPLE_OK) });
    await expect(page.locator("#leaf")).toHaveValue(SAMPLE_OK);
    await expect(page.getByTestId("conv-leaf")).toBeEmpty();
  });

  test("converts a binary DER file to PEM and says so", async ({ page }) => {
    const der = Buffer.from(SAMPLE_OK.replace(/-----[A-Z ]+-----|\s/g, ""), "base64");
    await page
      .locator('input[data-for="inter"]')
      .setInputFiles({ name: "leaf.der", mimeType: "application/octet-stream", buffer: der });
    await expect(page.locator("#inter")).toHaveValue(/^-----BEGIN CERTIFICATE-----\n/);
    await expect(page.getByTestId("conv-inter")).toContainText("This file was binary (DER). Converted to PEM text");
    expect((await page.locator("#inter").inputValue()).replace(/\s/g, "")).toBe(SAMPLE_OK.replace(/\s/g, ""));
  });

  test("refuses a private key file and does not show its content", async ({ page }) => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ type: "pkcs8", format: "pem" }) as string;
    await page
      .locator('input[data-for="root"]')
      .setInputFiles({ name: "server.key", mimeType: "application/octet-stream", buffer: Buffer.from(pem) });
    await expect(page.getByTestId("conv-root")).toContainText(
      "This file contains a private key, so it was not loaded.",
    );
    await expect(page.locator("#root")).toHaveValue("");
  });

  test("warns at once when a private key is pasted", async ({ page }) => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const jwk = Buffer.from(JSON.stringify(privateKey.export({ format: "jwk" }))).toString("base64");
    await page.locator("#leaf").fill(jwk);
    await expect(page.getByRole("alert")).toContainText("This looks like a private key.");
    await page.getByRole("button", { name: "Check certificates" }).click();
    await expect(page.locator("#results")).toContainText("Never paste or share private keys");
  });

  test("the security policy stops the page sending data anywhere", async ({ page }) => {
    const requests = await watchNetwork(page);
    const outcome = await page.evaluate(async () => {
      try {
        await fetch("https://example.com/upload", { method: "POST", body: "certificate" });
        return "sent";
      } catch {
        return "blocked";
      }
    });
    expect(outcome).toBe("blocked");
    expect(requests.filter((u) => u.includes("example.com"))).toEqual([]);
  });
});

test.describe("screenshots for review", () => {
  for (const scheme of ["light", "dark"] as const) {
    test(`checklist and pre-check, ${scheme}`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.evaluate(() => document.fonts.ready);
      await group(page, "INSA security clearance certificate").getByRole("button", { name: "In progress" }).click();
      await group(page, "Exact legal organisation name").getByRole("button", { name: "Ready" }).click();
      await page.screenshot({
        path: `test-results/screens/${info.project.name}-${scheme}-checklist.png`,
        fullPage: true,
      });
      await page.locator("#t-certificates").click();
      await page.getByRole("button", { name: "Try sample: problems" }).click();
      await expect(page.locator("#verdict .num")).toHaveClass(/bad/);
      await page.screenshot({
        path: `test-results/screens/${info.project.name}-${scheme}-precheck.png`,
        fullPage: true,
      });
    });
  }
});
