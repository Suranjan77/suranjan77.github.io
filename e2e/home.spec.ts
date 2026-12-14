import { expect, test } from "@playwright/test";

for (const width of [390, 1366]) {
  test(`home artwork survives lesson Back and atlas navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    await page.goto("/");
    const figure = page.locator(".bk-frontis img");
    const checkHome = async () => {
      await expect(page.locator(".site-header")).toBeVisible();
      await expect(figure).toBeVisible();
      await figure.evaluate((image: HTMLImageElement) => image.decode());
      await expect(page.locator(".bk-frontis canvas, .bk-card canvas")).toHaveCount(0);
      return figure.evaluate((image: HTMLImageElement) => [image.currentSrc, image.width, image.height]);
    };
    const initial = await checkHome();
    await page.locator(".bk-narrow a[href^='/atlas/']").click();
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    await page.goBack();
    expect(await checkHome()).toEqual(initial);
    await page.getByRole("link", { name: "Browse all lessons" }).click();
    await expect(page).toHaveURL("/atlas");
    await page.locator(".bk-head-site").click();
    expect(await checkHome()).toEqual(initial);
    const emblems = page.locator("img.bk-emblem");
    await expect(emblems).toHaveCount(8);
    for (const emblem of await emblems.all()) {
      await emblem.scrollIntoViewIfNeeded();
      await emblem.evaluate((image: HTMLImageElement) => image.decode());
    }
  });
}
