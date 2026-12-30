import { expect, test } from "@playwright/test";

test("a rule that uses the place of each digit spreads the parcels over the shelves", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/atlas/data-structures/hash-tables");
  await page.locator("[data-scene-ready=true]").waitFor();
  const says = page.locator(".ls-says");
  await expect(says).toContainText("8 labels on shelf 0");
  await page.getByRole("slider").press("ArrowRight");
  await expect(says).toContainText("1 label on shelf 8");
  await expect(says).toContainText("The fullest shelf holds 2 parcels");
  await page.getByRole("button", { name: "Look for 9100" }).click();
  await expect(says).toContainText("to find 9100");
  await page.getByRole("button", { name: "Digit 1 is 9" }).click();
  await expect(says).toContainText("0100");
});

test("a card can be dragged or moved with the keys, and the compares are counted again", async ({ page }) => {
  await page.goto("/atlas/search-algorithms/sorting");
  await page.locator("[data-scene-ready=true]").waitFor();
  const says = page.locator(".ls-says"), figure = page.locator(".ls-figure");
  await expect(says).toContainText("19 compares");
  await page.getByRole("button", { name: "In order" }).click();
  await expect(says).toContainText("7 compares");
  await page.getByRole("slider", { name: "Card 1", exact: true }).scrollIntoViewIfNeeded();
  const from = (await page.getByRole("slider", { name: "Card 1", exact: true }).boundingBox())!, to = (await page.getByRole("slider", { name: "Card 8", exact: true }).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(figure).toHaveAttribute("aria-label", /Cards 2, 3, 4, 5, 6, 7, 8, 1\./);
  await expect(says).toContainText("15 more compares");
  await page.getByRole("slider", { name: "Card 1", exact: true }).press("ArrowLeft");
  await expect(figure).toHaveAttribute("aria-label", /Cards 2, 3, 4, 5, 6, 7, 1, 8\./);
});

test("the colours settle, and another start can settle at a worse picture", async ({ page }) => {
  await page.goto("/atlas/classical-ml/k-means");
  await page.locator("[data-scene-ready=true]").waitFor();
  const says = page.locator(".ls-says");
  await expect(says).toContainText("15,107");
  await page.getByRole("button", { name: "One round" }).click();
  await expect(says).toContainText("One round took the error from 15,107 to 3,153");
  await page.getByRole("button", { name: "Until nothing moves" }).click();
  await expect(says).toContainText("1,391");
  await expect(page.getByRole("button", { name: "One round" })).toBeDisabled();
  await page.getByRole("slider", { name: "Colour 1" }).press("Shift+ArrowUp");
  await expect(page.getByRole("button", { name: "One round" })).toBeEnabled();
  await page.goto("/atlas/classical-ml/k-means?step=3");
  await page.locator("[data-scene-ready=true]").waitFor();
  await page.getByRole("button", { name: "Until nothing moves" }).click();
  await expect(says).toContainText("2,296");
});
