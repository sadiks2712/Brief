import fs from "node:fs";
import { expect, test } from "@playwright/test";

test.describe("P0 End-to-End Flow", () => {
  test("landing -> sample request -> analyze -> all 3 statuses -> click evidence -> edit brief -> export Markdown -> reload autosave", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        name: /Clarity before commitment\./i,
      })
    ).toBeVisible();

    await page
      .getByRole("link", { name: /Analyze a request/i })
      .click();
    await expect(page).toHaveURL(/\/workspace/);

    // Create first project from empty workspace state
    await page
      .getByTestId("empty-workspace-state")
      .getByRole("button", { name: /Create your first project/i })
      .click();

    // Load sample request and analyze
    await page.getByRole("button", { name: "Bakery Website" }).click();
    await page.getByRole("button", { name: /Analyze Request/i }).click();

    await expect(page.getByTestId("demo-mode-badge")).toBeVisible();
    await expect(page.getByTestId("count-confirmed")).toContainText("Confirmed: 3");
    await expect(page.getByTestId("count-unclear")).toContainText("Unclear: 2");
    await expect(page.getByTestId("count-missing")).toContainText("Missing: 1");

    // Click evidence quote and verify highlight
    await page
      .getByRole("button", { name: /Highlight quote: contact form/i })
      .click();
    const mark = page
      .getByTestId("highlighted-request-text")
      .locator("mark");
    await expect(mark).toHaveText("contact form");

    // Verify an unclear item by user ("Launch before the festival" is second unclear item)
    const verifyCheckboxes = page.getByRole("checkbox", {
      name: /Verified by me/i,
    });
    await verifyCheckboxes.nth(4).check();

    // Switch to Project Brief tab and edit
    await page.getByRole("tab", { name: /Project Brief/i }).click();
    await expect(page.getByTestId("brief-builder")).toBeVisible();

    const constraintInput = page.getByLabel(
      "Add user-added item to Technical & Scope Constraints"
    );
    await constraintInput.fill("WCAG AA keyboard support");
    await constraintInput.press("Enter");
    await expect(page.getByText("WCAG AA keyboard support")).toBeVisible();

    // Export Markdown and inspect downloaded file
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Export Markdown/i }).click(),
    ]);
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    const mdContent = fs.readFileSync(downloadPath!, "utf8");
    expect(mdContent).toContain("# Bakery Website");
    expect(mdContent).toContain("WCAG AA keyboard support [User-added]");
    expect(mdContent).toContain('Evidence: "contact form"');

    // Reload page and confirm autosave restored project
    await page.reload();
    await expect(page.getByTestId("results-dashboard")).toBeVisible();
    await page.getByRole("tab", { name: /Project Brief/i }).click();
    await expect(page.getByText("WCAG AA keyboard support")).toBeVisible();
  });

  test("hero responsive layout has no horizontal overflow at 360px, 768px, 1440px and supports interactive highlights", async ({
    page,
  }) => {
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 780 });
      await page.goto("/");

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
      );
      expect(overflow, `Unexpected horizontal scroll at ${width}px`).toBe(
        false
      );

      if (width === 360) {
        const ctaBox = await page
          .getByRole("link", { name: /Analyze a request/i })
          .boundingBox();
        expect(ctaBox).not.toBeNull();
        expect(ctaBox!.y + ctaBox!.height).toBeLessThanOrEqual(780);
      }
    }

    // Verify interactive hero quote highlight on hover/click
    const visual = page.getByTestId("hero-example-visual");
    await visual.getByRole("button", { name: /Unclear/i }).click();
    await expect(
      page
        .getByTestId("hero-example-message")
        .locator('[data-highlight-key="unclear"]')
    ).toHaveAttribute("data-active", "true");
    await expect(
      page
        .getByTestId("hero-example-message")
        .locator('[data-highlight-key="confirmed"]')
    ).toHaveAttribute("data-active", "false");
  });
});
