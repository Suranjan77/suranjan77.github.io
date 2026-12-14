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

test("legacy ranks are inspectable in a narrow embed", async ({browser})=>{
  const page=await browser.newPage({viewport:{width:320,height:780},hasTouch:true});
  for(const [i,k] of [1,2,3,1,6,16].entries()){
    await page.goto("/atlas/linear-algebra/svd-low-rank?embed=1&step="+(i+1));
    await expect(page.getByRole("slider",{name:"Layers kept"})).toHaveValue(String(k));
    await expect(page.getByRole("button",{name:"Copy view"})).toBeHidden();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  await page.locator(".lab-diagram").tap();
  await expect(page.getByRole("spinbutton",{name:"Row"})).not.toHaveValue("9");
  await page.close();
});
