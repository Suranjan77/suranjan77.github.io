import {test,expect} from "@playwright/test";
test("move a value, change weights and inspect a masked token",async ({page})=>{
  await page.goto("/atlas/llms/self-attention");
  const result=page.locator(".lab-reading");
  await expect(result).toContainText("Output (1, 1)");
  await page.getByRole("button",{name:"Pin output"}).click();
  await page.getByRole("slider",{name:"Value x"}).press("End");
  await expect(result).toContainText("Output (2, 1)");
  await page.getByRole("button",{name:"Try 3 : 1"}).click();
  await page.reload();
  await expect(result).toContainText("Output (1.5, 0.5)");
  await page.getByRole("button",{name:"4 glass"}).click();
  await expect(result).toContainText("masked");
  await page.getByRole("slider",{name:"Value x"}).press("Home");
  await expect(result).toContainText("Output (1.5, 0.5)");
});
