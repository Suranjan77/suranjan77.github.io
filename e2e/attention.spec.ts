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

test("the mask in each legacy embed changes the allowed tokens", async ({browser})=>{
  const page=await browser.newPage({viewport:{width:320,height:780},hasTouch:true,reducedMotion:"reduce"});
  for(const i of [1,2]){
    await page.goto("/atlas/llms/self-attention?embed=1&step="+i);
    await expect(page.getByRole("button",{name:"Causal mask"})).toHaveAttribute("aria-pressed",String(i===1));
    await page.getByRole("button",{name:"4 glass"}).tap();
    await expect(page.locator(".lab-reading")).toContainText(i===1?"masked":"contributes");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  await page.close();
});
