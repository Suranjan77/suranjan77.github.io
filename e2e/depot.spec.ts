import { expect, test } from "@playwright/test";

test("a parcel is found by hand, then a day is run", async ({ page }) => {
  await page.goto("/depot");
  await page.getByRole("button", { name: "Parcel 14, look at the label" }).press("Enter");
  await expect(page.getByText("Found after 1 look")).toBeVisible();
  await page.getByRole("button", { name: "Put them on ten shelves" }).click();
  await page.getByRole("button", { name: "Shelf 2, look at the label" }).press("Enter");
  await page.getByRole("button", { name: "Run a day with 1,000 parcels" }).click();
  await page.getByRole("button", { name: "Go to closing time" }).click();
  await expect(page.getByText("One long row helped 18 of 72")).toBeVisible();
  await expect(page.getByText("10 shelves, by last digit helped all 72 visitors")).toBeVisible();
});

test("a learner's rule runs the depot", async ({ page }) => {
  await page.goto("/depot?v.part=2&v.size=2");
  await page.getByRole("textbox", { name: /Your Python program/ }).fill("def shelf(number):\n    return number % 1000\n");
  await page.getByRole("button", { name: "Store the parcels by this rule" }).click();
  await expect(page.getByText("The parcels are on your shelves")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Go to closing time" }).click();
  await expect(page.getByText("Your rule helped all 72 visitors")).toBeVisible();
});
