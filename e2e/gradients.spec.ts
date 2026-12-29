import { expect, test } from "@playwright/test";

const route = "/atlas/calculus/gradients";

test("the walk changes with its direction and the steepest way can be found", async ({ page }) => {
  await page.goto(route);
  const says = page.locator(".ls-says"), way = page.getByRole("slider", { name: "Walking direction" });
  await expect(says).toContainText("goes up 2 for each step");
  await way.press("ArrowLeft");
  await expect(says).not.toContainText("goes up 2 for each step");
  await page.getByRole("button", { name: "Face the steepest way up" }).click();
  await expect(says).toContainText("4.47 for each step");
  await page.reload();
  await expect(says).toContainText("4.47 for each step");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(says).toContainText("goes up 2 for each step");
});

test("examples open in a narrow embed, and a nearly level walk is not called level", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 780 }, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage(), says = page.locator(".ls-says");
  for (const [i, expected] of ["up 2 ", "4.47", "along a contour line", "3.73", "not the bottom"].entries()) {
    await page.goto(`${route}?embed=1&step=${i + 1}`);
    await expect(says).toContainText(expected);
  }
  await page.goto(route + "?embed=1&angle=333.6");
  await expect(says).toContainText("0.01");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await context.close();
});
