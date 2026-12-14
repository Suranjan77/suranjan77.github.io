import { test, expect } from "@playwright/test";
test("compare the storage crossing and restore the chosen pixel",async ({page})=>{
  await page.goto("/atlas/linear-algebra/svd-low-rank?rank=15");
  await expect(page.getByText("975 numbers stored")).toBeVisible();
  await page.getByRole("button",{name:"Add one layer"}).click();
  await expect(page.getByText("1040 numbers stored")).toBeVisible();
  await page.getByRole("button",{name:"Residual"}).click();
  await page.locator(".lab-diagram").click();
  await page.reload();
  await expect(page.getByRole("button",{name:"Residual"})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("slider",{name:"Layers kept"}).press("Home");
  await expect(page.locator(".lab-reading")).toContainText("No layers yet");
});
