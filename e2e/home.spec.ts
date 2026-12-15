import { expect, test } from "@playwright/test";

for (const width of [390, 1366]) {
  test(`home experiment survives lesson Back and atlas navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    await page.goto("/");
    const figure = page.locator(".bk-frontis svg");
    const checkHome = async () => {
      await expect(page.locator(".site-header")).toBeVisible();
      await expect(figure).toBeVisible();
      await expect(page.locator(".bk-frontis canvas, .bk-card canvas")).toHaveCount(0);
      return figure.evaluate(el => [el.clientWidth, el.clientHeight]);
    };
    const initial = await checkHome();
    const slider = page.getByRole("slider", { name: "Tilt the line" });
    const result = page.locator(".bk-fit-result");
    await expect(result).toContainText("3.16");
    await slider.press("End");
    await expect(result).toContainText("1.48");
    await slider.press("Home");
    await expect(result).toContainText("28.36");
    await page.getByRole("button", { name: "Best fit" }).click();
    await expect(result).toContainText("0.92");
    await expect(slider).toHaveValue("0.6");
    await page.locator(".bk-narrow a[href^='/atlas/']").click();
    await expect(page.locator("[data-scene-ready]")).toBeAttached({ timeout: 15_000 });
    await page.goBack();
    expect(await checkHome()).toEqual(initial);
    await expect(slider).toHaveValue("0.6");
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(result).toContainText("3.16");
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
