import { expect, test } from "@playwright/test";

const path = "/atlas/linear-algebra/matrices-as-transformations";

test.describe("standalone matrix transformations", () => {
  test("dragging the first basis tip changes the image and survives a reload", async ({ page }) => {
    await page.goto(path);
    const tip = page.locator('.nb-visual g[style*="grab"] circle[fill="transparent"]').first();
    const bounds = await tip.boundingBox();
    if (!bounds) throw new Error("Missing basis handle");
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - bounds.width * .3, y);
    await page.mouse.up();
    await expect(page.getByRole("slider", { name: "Tip x" })).toHaveValue("0.5");
    await expect(page).toHaveURL(/[?&]v.ax=0.5/);
    await page.reload();
    await expect(page.locator(".nb-reading")).toContainText("signed area is 0.5");
  });

  test("focus keeps the arrows and the singular example can recover", async ({ page }) => {
    await page.goto(path + "?step=4");
    await expect(page.locator(".nb-reading")).toContainText("collapsed");
    await page.getByRole("button", {name:/Second · square/}).click();
    await page.getByRole("slider", {name:"Tip y"}).press("ArrowRight");
    await expect(page.locator(".nb-reading")).toContainText("signed area is 0.05");
    await expect(page).not.toHaveURL(/[?&]step=/);
    await page.reload();
    await expect(page.locator(".nb-reading")).toContainText("signed area is 0.05");
  });

  test("the site header returns on leaving the experiment", async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-scene-ready]")).toBeAttached();
    await expect(page.locator(".site-header")).toBeHidden();
    await expect(page.locator(".site-footer")).toBeHidden();
    await page.locator(".nb-nav a").click();
    await expect(page.locator(".site-header")).toBeVisible();
    await page.goBack();
    await expect(page.locator(".nb-visual")).toBeVisible();
  });

  test("one live result and a keyboard-accessible calculation", async ({ page }) => {
    await page.goto(path);
    await expect(page.locator(".nb-workbench [aria-live]")).toHaveCount(1);
    await page.locator(".nb-working summary").press("Space");
    await expect(page.locator(".nb-working")).toContainText("a₁b₂");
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
