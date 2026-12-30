import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { width: 320, height: 740 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
] as const;

test.describe("Responsive Verification Across All Viewports", () => {
  test("landing page has zero horizontal overflow, working mobile menu, and no console errors at 320px–1920px", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/");

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.evaluate(() => window.scrollTo(0, 0));

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Landing horizontal overflow at ${vp.width}px`
      ).toBeLessThanOrEqual(overflow.clientWidth);

      // Primary CTA and New Brief trigger stay within horizontal viewport bounds
      const ctaBox = await page
        .getByRole("link", { name: /Analyze a request/i })
        .boundingBox();
      expect(ctaBox).not.toBeNull();
      expect(ctaBox!.x).toBeGreaterThanOrEqual(0);
      expect(ctaBox!.x + ctaBox!.width).toBeLessThanOrEqual(vp.width + 1);

      const newBriefBox = await page
        .getByRole("link", { name: "New Brief" })
        .boundingBox();
      expect(newBriefBox).not.toBeNull();
      expect(newBriefBox!.x + newBriefBox!.width).toBeLessThanOrEqual(
        vp.width + 1
      );

      // On mobile/tablet (< 1024px), verify hamburger menu opens & closes cleanly on link click
      if (vp.width < 1024) {
        const toggleBtn = page.getByRole("button", {
          name: /Open navigation menu/i,
        });
        await expect(toggleBtn).toBeVisible();
        await toggleBtn.click();
        await expect(
          page.getByRole("button", { name: /Close navigation menu/i })
        ).toHaveAttribute("aria-expanded", "true");

        await page
          .locator("#hero-mobile-menu")
          .getByRole("link", { name: "How It Works" })
          .click();
        await expect(
          page.getByRole("button", { name: /Open navigation menu/i })
        ).toHaveAttribute("aria-expanded", "false");
      }
    }

    expect(errors).toEqual([]);
  });

  test("workspace (analysed project + dropdowns + tabs) and /new fit 320px–1920px cleanly", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    // Check /new across key breakpoints
    await page.goto("/new");
    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        overflow.scrollWidth,
        `/new horizontal overflow at ${vp.width}px`
      ).toBeLessThanOrEqual(overflow.clientWidth);
    }

    // Create & analyze a full project in /workspace
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/workspace");
    await page
      .getByTestId("empty-workspace-state")
      .getByRole("button", { name: /Create your first project/i })
      .click();
    await page.getByRole("button", { name: "Bakery Website", exact: true }).click();
    await page.getByRole("button", { name: /Analyze Request/i }).click();
    await expect(page.getByTestId("results-dashboard")).toBeVisible();

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);

      // Check Request pane on mobile/tablet and Results pane tabs
      if (vp.width < 1024) {
        await page.getByRole("tab", { name: /^Request$/i }).click();
        const reqOverflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(
          reqOverflow.scrollWidth,
          `Workspace Request pane horizontal overflow at ${vp.width}px`
        ).toBeLessThanOrEqual(reqOverflow.clientWidth);
        await page.getByRole("tab", { name: /^Results/i }).click();
      }
      await page.getByRole("tab", { name: /Analysis Results/i }).click();
      let overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Workspace Results horizontal overflow at ${vp.width}px`
      ).toBeLessThanOrEqual(overflow.clientWidth);

      // Brief, Questions, Checklist tabs
      for (const tabPattern of [
        /Project Brief/i,
        /Client Questions/i,
        /Checklist/i,
      ]) {
        await page.getByRole("tab", { name: tabPattern }).click();
        overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(
          overflow.scrollWidth,
          `Workspace tab ${tabPattern} horizontal overflow at ${vp.width}px`
        ).toBeLessThanOrEqual(overflow.clientWidth);
      }

      // Navbar project selector dropdown fits strictly inside viewport (especially 320px)
      await page.getByTestId("project-selector-trigger").click();
      const menuBox = await page
        .getByTestId("project-selector-menu")
        .boundingBox();
      expect(menuBox).not.toBeNull();
      expect(menuBox!.x).toBeGreaterThanOrEqual(0);
      expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(vp.width + 1);
      await page.keyboard.press("Escape");

      // Primary actions accessible inside viewport
      const newBtnBox = await page
        .getByTestId("workspace-navbar")
        .getByRole("button", { name: "New Brief" })
        .boundingBox();
      expect(newBtnBox).not.toBeNull();
      expect(newBtnBox!.x + newBtnBox!.width).toBeLessThanOrEqual(
        vp.width + 1
      );

      const exportBtnBox = await page
        .getByTestId("workspace-navbar")
        .getByRole("button", { name: /Export/i })
        .boundingBox();
      expect(exportBtnBox).not.toBeNull();
      expect(exportBtnBox!.x + exportBtnBox!.width).toBeLessThanOrEqual(
        vp.width + 1
      );
    }

    expect(errors).toEqual([]);
  });
});
