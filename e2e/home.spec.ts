import { expect, test } from "@playwright/test";

test("a visitor can find the watch from a shared lesson and read it with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/atlas/classical-ml/regression");
  await expect(page).toHaveTitle(/How Computers Work/);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const field = page.getByRole("combobox", { name: "Search lessons, topics and pages" });
  await field.fill("watch");
  await expect(page.getByRole("option", { name: /Arrays in a fitness watch/ })).toBeVisible();
  await field.press("Enter");
  await expect(page).toHaveURL(/\/#watch$/);
  const watch = page.locator("#watch");
  await expect(watch.locator("output")).toContainText("Minute 3 → index 2");
  await watch.getByRole("button", { name: /Minute 1,/ }).press("Space");
  await expect(watch.locator("output")).toContainText("The watch reads 43 steps");
  await expect(watch.locator("output")).toContainText("index 0");
  await page.locator(".bk-nav-menu summary").click();
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Probability/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(340);
});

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
    for (const subject of ["Data structures and algorithms", "High-performance computing", "Maths", "AI", "Software engineering"]) {
      await expect(page.getByRole("heading", { name: new RegExp(` ${subject}$`) })).toBeVisible();
    }
    await expect(emblems).toHaveCount(12);
    for (const emblem of await emblems.all()) {
        await emblem.scrollIntoViewIfNeeded();
        await emblem.evaluate((image: HTMLImageElement) => image.decode());
    }
    await page.locator("#lessons summary").first().press("Enter");
    await expect(page.getByRole("link", {name:"Arrays and dynamic arrays"})).toBeVisible();
  });
}
