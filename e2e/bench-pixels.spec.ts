import { expect, test } from "@playwright/test";

test("the same sixteen pixels need four trips or sixteen, depending on the order", async ({ page }) => {
  await page.goto("/atlas/parallel-computing/pixels");
  const read = page.getByRole("slider", { name: "Pixels read" });
  const says = page.locator(".ls-says");
  await expect(says).toContainText("fetched from the store room");
  await read.press("ArrowRight");
  await expect(says).toContainText("already on the shelf");
  await read.press("End");
  await expect(says).toContainText("took 4 trips");
  await expect(says).toContainText("Down the columns, the same pixels take 16 trips");
  await page.getByRole("button", { name: "Down the columns" }).click();
  await read.press("End");
  await expect(says).toContainText("took 16 trips");
});
