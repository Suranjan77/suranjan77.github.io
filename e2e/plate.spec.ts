import { expect, test } from "@playwright/test";

const path = "/atlas/linear-algebra/matrices-as-transformations";

test.describe("the matrices plate", () => {
  test("dragging the mark along the ruler sets ?step=", async ({ page }) => {
    await page.goto(`${path}?debug`);
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    await page.evaluate(() => (window as unknown as { sketch: { set(p: number): void } }).sketch.set(0.6));
    await expect(page).toHaveURL(/[?&]step=4/);
    await expect(page.locator("figure figcaption")).toContainText("Flattened, det A = 0.02");
  });

  test("the body-level ArrowRight still moves to ?step=2", async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    await page.locator("body").press("ArrowRight");
    await expect(page).toHaveURL(/[?&]step=2/);
  });

  test("the plate takes the whole screen; the site header returns after navigating away", async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    await expect(page.locator(".site-header")).toBeHidden();
    await expect(page.locator(".site-footer")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(2);
    await page.locator("body").press("l");
    await expect(page.locator("#plate-lenses")).toBeVisible();
    await page.locator("body").press("Escape");
    await expect(page.locator("#plate-lenses")).toBeHidden();
    await page.goto("/atlas");
    await expect(page.locator(".site-header")).toBeVisible();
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
