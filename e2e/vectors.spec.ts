import { expect, test } from "@playwright/test";

const route = "/atlas/linear-algebra/vectors-and-dot-product";

test("turning the arrow through a right angle changes the sign, and the view survives a reload", async ({ page }) => {
  await page.goto(route);
  const says = page.locator(".ls-says"), tip = page.getByRole("slider", { name: "Tip of the red arrow" });
  await expect(says).toContainText("1.56 × 2 = 3.12");
  for (let i = 0; i < 12; i++) await tip.press("ArrowLeft");
  await expect(says).toContainText("no shadow at all");
  await tip.press("ArrowLeft");
  await expect(says).toContainText("negative");
  await page.reload();
  await expect(tip).toHaveAttribute("aria-valuenow", "95");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(says).toContainText("3.12");
});

test("the tip can be dragged, and the words disagree at 100 degrees", async ({ page }) => {
  await page.goto(route);
  const tip = page.getByRole("slider", { name: "Tip of the red arrow" }), says = page.locator(".ls-says");
  await tip.scrollIntoViewIfNeeded();
  const from = (await tip.boundingBox())!;
  const start = (await page.locator(".ls-figure").boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width * .15, start.y + start.height * .5, { steps: 8 });
  await page.mouse.up();
  await expect(says).toContainText("behind");
  await page.goto(route + "?step=6");
  await expect(says).toContainText("arch has the longest shadow");
  await expect(says).toContainText("line points in a more similar direction");
});
