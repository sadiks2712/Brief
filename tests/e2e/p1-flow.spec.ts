import { expect, test } from "@playwright/test";

test.describe("P1 End-to-End Flow", () => {
  test("questions, checklist with progress bar, copy actions, and project history save/reopen/delete", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/workspace");

    await page
      .getByTestId("empty-workspace-state")
      .getByRole("button", { name: /Create your first project/i })
      .click();

    await page.getByLabel("Project title").fill("Bakery Website");
    await page
      .getByRole("button", { name: "Bakery Website", exact: true })
      .click();
    await page.getByRole("button", { name: /Analyze Request/i }).click();
    await expect(page.getByTestId("results-dashboard")).toBeVisible();

    // Copy full brief
    await page.getByRole("tab", { name: /Project Brief/i }).click();
    await page.getByRole("button", { name: /Copy full brief/i }).click();
    await expect(page.getByRole("button", { name: /Copied brief/i })).toBeVisible();

    // Client Questions: edit + copy
    await page.getByRole("tab", { name: /Client Questions/i }).click();
    await page.getByRole("button", { name: /^Edit question:/i }).first().click();
    await page
      .getByLabel("Edit client question text")
      .fill("What is the exact festival launch date?");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(
      page.getByText("What is the exact festival launch date?")
    ).toBeVisible();
    await page.getByRole("button", { name: /Copy all/i }).click();
    await expect(page.getByRole("button", { name: /Copied all/i })).toBeVisible();

    // Checklist: add + complete + progress bar
    await page.getByRole("tab", { name: /Checklist/i }).click();
    await page.getByLabel("New deliverable item title").fill("Custom footer");
    await page.getByRole("button", { name: /Add item/i }).click();
    await page
      .getByRole("checkbox", { name: /Mark "Custom footer" complete/i })
      .check();
    const progressValue = await page
      .getByRole("progressbar", { name: /Deliverables completion progress/i })
      .getAttribute("aria-valuenow");
    expect(Number(progressValue)).toBeGreaterThan(0);

    // Navbar Project Selector: rename, clear, delete with confirmation
    await page.getByTestId("project-selector-trigger").click();
    await page
      .getByTestId("project-selector-menu")
      .getByRole("button", { name: "Rename Bakery Website" })
      .click();
    await page.getByRole("textbox", { name: "Rename project" }).fill("Bakery Festival Site");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByTestId("project-selector-trigger")).toContainText(
      "Bakery Festival Site"
    );
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Edit text" }).click();
    await page.getByRole("button", { name: /Clear/i }).click();
    await expect(page.getByTestId("results-dashboard")).not.toBeVisible();

    await page.getByTestId("project-selector-trigger").click();
    await page
      .getByTestId("project-selector-menu")
      .getByRole("button", { name: "Delete Bakery Festival Site" })
      .click();
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await expect(page.getByTestId("empty-workspace-state")).toBeVisible();
  });
});
