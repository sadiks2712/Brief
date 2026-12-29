import { expect, test } from "@playwright/test";

test.describe("P2 End-to-End Flow", () => {
  test("landing extra sections -> sample deep link -> PDF export -> JSON backup export and import", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __printCalls: number }).__printCalls = 0;
      window.print = () => {
        (window as unknown as { __printCalls: number }).__printCalls += 1;
      };
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Built for evidence, not guesswork/i })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Try a sample client request/i })
    ).toBeVisible();

    // Open Bakery sample directly from the landing page
    await page
      .getByRole("link", { name: /Open sample in workspace/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/workspace\?sample=bakery/);
    await expect(page.getByLabel("Client project request text")).toHaveValue(
      /Build a modern website for my bakery/i
    );

    await page.getByRole("button", { name: /Analyze Request/i }).click();
    await expect(page.getByTestId("results-dashboard")).toBeVisible();

    // Export PDF from Project Brief tab
    await page.getByRole("tab", { name: /Project Brief/i }).click();
    await page.getByRole("button", { name: /Export PDF/i }).click();
    const printCalls = await page.evaluate(
      () => (window as unknown as { __printCalls: number }).__printCalls
    );
    expect(printCalls).toBe(1);

    // Export JSON backup
    const downloadPromise = page.waitForEvent("download");
    await page
      .getByTestId("brief-builder")
      .getByRole("button", { name: /Export JSON/i })
      .click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/-backup\.json$/);
    const downloadedPath = await download.path();
    expect(downloadedPath).toBeTruthy();

    // Clear workspace, then restore from the exported JSON backup
    await page.getByRole("button", { name: "Edit text" }).click();
    await page.getByRole("button", { name: /Clear/i }).click();
    await expect(page.getByTestId("results-dashboard")).not.toBeVisible();

    await page
      .getByLabel("Import JSON backup file")
      .setInputFiles(downloadedPath!);

    await expect(page.getByTestId("results-dashboard")).toBeVisible();
    await expect(
      page.getByText(/Imported backup: restored/i).first()
    ).toBeVisible();
  });
});
