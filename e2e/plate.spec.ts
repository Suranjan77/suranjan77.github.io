import { expect, test } from "@playwright/test";

const path = "/atlas/linear-algebra/matrices-as-transformations";

test.describe("standalone matrix transformations", () => {
  test("dragging an arrow carries the whole grid and survives a reload", async ({ page }) => {
    await page.goto(path);
    const tip = page.getByRole("slider", { name: "Right arrow" });
    const bounds = await tip.boundingBox();
    if (!bounds) throw new Error("Missing arrow tip");
    const x = bounds.x + 26, y = bounds.y + 26;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 60, y, { steps: 4 });
    await page.mouse.up();
    await expect(page).toHaveURL(/[?&]v.ax=0\.\d/);
    const text = await page.locator(".ls-says").innerText();
    expect(text).toMatch(/covers 0\.\d+ times/);
    await page.reload();
    await expect(page.locator(".ls-says")).toHaveText(text.trim());
  });

  test("the keyboard moves an arrow and brings a flattened grid back", async ({ page }) => {
    await page.goto(path + "?step=4");
    await expect(page.locator(".ls-says")).toContainText("flattened");
    await page.getByRole("slider", { name: "Up arrow" }).press("ArrowUp");
    await expect(page.locator(".ls-says")).toContainText("covers 0.05 times");
    await expect(page).not.toHaveURL(/[?&]step=/);
    await page.reload();
    await expect(page.locator(".ls-says")).toContainText("covers 0.05 times");
  });

  test("a shared experiment has a compact header and the topic restores full navigation", async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-scene-ready]")).toBeAttached();
    await expect(page.locator(".site-header .bk-head-site")).toHaveText("How Computers Work");
    await expect(page.locator(".site-header nav")).toBeHidden();
    await expect(page.locator(".site-footer")).toBeHidden();
    await page.locator(".nb-nav a:visible").click();
    await expect(page.locator(".site-header nav")).toBeVisible();
    await page.goBack();
    await expect(page.locator(".ls-figure")).toBeVisible();
  });

  test("one live result and a keyboard-accessible calculation", async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-scene-ready] [role=status]")).toHaveCount(1);
    await page.locator(".nb-working summary").press("Space");
    await expect(page.locator(".nb-working")).toContainText("determinant");
    await page.locator(".nb-working summary").press("Space");
    await expect(page.locator(".nb-working > div")).toBeHidden();
  });

  test("fits a narrow phone with equations open", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(path);
    await expect(page.locator("[data-scene-ready]")).toBeAttached();
    await page.getByText("Equations & assumptions", {exact:true}).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});
