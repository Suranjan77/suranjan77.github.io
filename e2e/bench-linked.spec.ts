import { expect, test } from "@playwright/test";

test("undo and redo follow the links, and typing after an undo loses what came after", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/atlas/data-structures/linked-lists");
  const says = page.locator(".ls-says"), undo = page.getByRole("button", { name: /Undo/ }), redo = page.getByRole("button", { name: /Redo/ });
  const text = (words: string) => page.getByLabel("The page says: " + words, { exact: true });
  await expect(text("The cat sat")).toBeVisible();
  await expect(redo).toBeDisabled();
  await undo.click();
  await undo.press("Enter");
  await expect(text("The")).toBeVisible();
  await expect(says).toContainText("“cat” is not deleted");
  await page.keyboard.press("Control+y");
  await expect(text("The cat")).toBeVisible();
  await page.keyboard.press("Control+z");
  await page.getByRole("button", { name: "dog", exact: true }).click();
  await expect(says).toContainText("Those 2 words cannot be redone any more");
  await expect(redo).toBeDisabled();
  await expect(page.locator(".ls-figure")).toContainText("nothing leads here now");
  await page.reload();
  await expect(text("The dog")).toBeVisible();
  for (let i = 0; i < 2; i++) await undo.click();
  await expect(undo).toBeDisabled();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(text("The cat sat")).toBeVisible();
});
