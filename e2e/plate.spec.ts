import { expect, test } from "@playwright/test";

const path = "/atlas/linear-algebra/matrices-as-transformations";

test.describe("the matrices plate", () => {
  test("dragging the mark along the ruler sets ?step=", async ({ page }) => {
    await page.goto(`${path}?debug`);
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    await page.evaluate(() => (window as unknown as { sketch: { set(p: number): void } }).sketch.set(0.6));
    await expect(page).toHaveURL(/[?&]step=4/);
    await expect(page.locator(".plate-observation[aria-current=step] h3")).toHaveText("Flat loses information");
  });

  test("the body-level ArrowRight still moves to ?step=2", async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    await page.locator("body").press("ArrowRight");
    await expect(page).toHaveURL(/[?&]step=2/);
  });

  test("the page scrolls to its footer, and the body still scrolls after navigating away", async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    await page.mouse.wheel(0, 100_000);
    await expect.poll(() => page.evaluate(() => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4)).toBe(true);
    await page.goto("/atlas");
    const overflow = await page.evaluate(() => getComputedStyle(document.documentElement).overflow + "|" + getComputedStyle(document.body).overflow);
    expect(overflow).not.toContain("hidden hidden");
    expect(await page.evaluate(() => !document.getElementById("sheet-css-host") && !document.getElementById("sheet-css"))).toBe(true);
  });

  test("one live region in the figure, one codex on the page", async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    await expect(page.locator("figure [aria-live]")).toHaveCount(1);
    await expect(page.locator('[aria-label="Explanation of the Plate"]')).toHaveCount(1);
  });

  test("fits a phone without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(path);
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});
