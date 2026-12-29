import { expect, test } from "@playwright/test";

const route = "/atlas/linear-algebra/svd-low-rank";

test("adding layers passes the size of the original, and a chosen pixel survives a reload", async ({ page }) => {
  await page.goto(route + "?rank=15");
  const says = page.locator(".ls-says");
  await expect(says).toContainText("975 numbers");
  await page.getByRole("button", { name: "Add a layer" }).click();
  await expect(says).toContainText("1040 numbers");
  await expect(says).toContainText("more than the 1024 in the original");
  await page.goto(route + "?rank=3");
  await page.locator(".ls-pick").click({ position: { x: 20, y: 20 } });
  const reading = await says.textContent();
  await page.reload();
  await expect(says).toHaveText(reading!);
});

test("older example links open the same number of layers", async ({ page }) => {
  for (const [i, layers] of [1, 2, 3, 1, 6, 16].entries()) {
    await page.goto(`${route}?embed=1&step=${i + 1}`);
    await expect(page.locator(".ls-says")).toContainText(`${layers * 65} numbers`);
  }
});
