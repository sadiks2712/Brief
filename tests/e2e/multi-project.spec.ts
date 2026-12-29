import { expect, test } from "@playwright/test";

test.describe("Multi-Project & Premium Navbar E2E", () => {
  test("Project A & B isolation, navbar switching, theme persistence, refresh, rename, delete, and empty state", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/workspace");

    // 1. Empty state
    await expect(page.getByText("Your workspace is ready.")).toBeVisible();
    await expect(
      page.getByText(
        "Create your first project to turn client requests into clear project briefs."
      )
    ).toBeVisible();

    // Toggle dark theme and verify persistence across reload
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);

    // 2. Create Project A, analyse request A, and edit its brief
    await page
      .getByTestId("empty-workspace-state")
      .getByRole("button", { name: /Create your first project/i })
      .click();
    await page.getByLabel("Project title").fill("Project A");
    await page.getByRole("button", { name: "Bakery Website", exact: true }).click();
    await page.getByRole("button", { name: /Analyze Request/i }).click();
    await expect(page.getByTestId("results-dashboard")).toBeVisible();

    // Verify Share & Export dropdowns on active project
    await page.getByRole("button", { name: /Share/i }).click();
    await page.getByRole("menuitem", { name: /Copy summary/i }).click();
    await page.getByRole("button", { name: /^Export/i }).click();
    await page.getByRole("menuitem", { name: /Copy plain text/i }).click();

    await page.getByRole("tab", { name: /Project Brief/i }).click();
    const budgetInput = page.getByLabel("Add user-added item to Budget");
    await budgetInput.fill("Project A budget $5,000");
    await budgetInput.press("Enter");
    await expect(page.getByText("Project A budget $5,000")).toBeVisible();

    // 3. Create Project B via navbar + New Project and analyse a different request
    await page
      .getByTestId("workspace-navbar")
      .getByRole("button", { name: "New Project" })
      .click();
    await page.getByLabel("Project title").fill("Project B");
    await page.getByRole("button", { name: "Student Mobile App" }).click();
    await page.getByRole("button", { name: /Analyze Request/i }).click();
    await expect(page.getByTestId("results-dashboard")).toContainText(
      "Student Learning Mobile App"
    );

    // Confirm B contains nothing from A
    await page.getByRole("tab", { name: /Project Brief/i }).click();
    await expect(page.getByText("Project A budget $5,000")).not.toBeVisible();
    await expect(page.getByText("Bakery website")).not.toBeVisible();

    // 4. Switch back to A via navbar project selector
    await page.getByTestId("project-selector-trigger").click();
    await page
      .getByTestId("project-selector-menu")
      .getByRole("menuitem", { name: /^Project A\b/i })
      .click();
    await expect(page.getByText("Project A budget $5,000")).toBeVisible();
    await page.getByRole("tab", { name: /Analysis Results/i }).click();
    await expect(page.getByTestId("results-dashboard")).toContainText(
      "Bakery Website"
    );

    // 5. Refresh and confirm both projects remain and A is still active
    await page.reload();
    await expect(page.getByTestId("project-selector-trigger")).toContainText(
      "Project A"
    );
    await expect(page.getByTestId("results-dashboard")).toContainText(
      "Bakery Website"
    );

    // 6. Rename A, delete B, and confirm A is unchanged
    await page.getByTestId("project-selector-trigger").click();
    await page
      .getByTestId("project-selector-menu")
      .getByRole("button", { name: "Rename Project A" })
      .click();
    await page
      .getByRole("textbox", { name: "Rename project" })
      .fill("Project A Renamed");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByTestId("project-selector-trigger")).toContainText(
      "Project A Renamed"
    );

    await page
      .getByTestId("project-selector-menu")
      .getByRole("button", { name: "Delete Project B" })
      .click();
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await expect(page.getByTestId("results-dashboard")).toContainText(
      "Bakery Website"
    );

    // 7. Delete active project and verify empty state
    await page.getByTestId("project-selector-trigger").click();
    await page
      .getByTestId("project-selector-menu")
      .getByRole("button", { name: "Delete Project A Renamed" })
      .click();
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await expect(page.getByTestId("empty-workspace-state")).toBeVisible();
  });

  test("warns on two open tabs instead of silently overwriting and fits mobile 360px navbar", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const tab1 = await context.newPage();
    const tab2 = await context.newPage();

    await tab1.goto("/workspace");
    await tab1
      .getByTestId("empty-workspace-state")
      .getByRole("button", { name: /Create your first project/i })
      .click();
    await tab1.getByLabel("Project title").fill("Tab 1 Project");
    await tab1.waitForTimeout(200);

    await tab2.goto("/workspace");
    await expect(tab2.getByTestId("project-selector-trigger")).toContainText(
      "Tab 1 Project"
    );

    // Tab 2 creates a second project -> Tab 1 detects newer stored data and warns
    await tab2
      .getByTestId("workspace-navbar")
      .getByRole("button", { name: "New Project" })
      .click();
    await tab2.getByLabel("Project title").fill("Tab 2 Project");
    await tab2.waitForTimeout(200);

    await expect(
      tab1.getByTestId("cross-tab-conflict-banner")
    ).toBeVisible();

    await tab1
      .getByRole("button", { name: /Load latest from storage/i })
      .click();
    await expect(tab1.getByTestId("project-selector-trigger")).toContainText(
      "Tab 2 Project"
    );

    // Mobile 360px navbar check: New Project & Export accessible with zero horizontal scroll
    await tab1.setViewportSize({ width: 360, height: 800 });
    const overflow = await tab1.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
    await expect(
      tab1
        .getByTestId("workspace-navbar")
        .getByRole("button", { name: "New Project" })
    ).toBeVisible();
    await expect(
      tab1
        .getByTestId("workspace-navbar")
        .getByRole("button", { name: /Export/i })
    ).toBeVisible();

    await context.close();
  });
});
