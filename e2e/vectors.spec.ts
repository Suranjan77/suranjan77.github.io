import { expect, test } from "@playwright/test";

const route = "/atlas/linear-algebra/vectors-and-dot-product";

test("the six standalone examples preserve their original links", async ({ page }) => {
  for (const [i, angle] of [30, 90, 130, 30, 120, 100].entries()) {
    await page.goto(`${route}?step=${i+1}`);
    await expect(page.getByRole("slider").first()).toHaveValue(String(angle));
    await expect(page.getByRole("slider")).toHaveCount(i < 4 ? 3 : 1);
  }
});

test("keyboard exploration, comparison, reload, undo and reset", async ({ page }) => {
  await page.goto(route);
  const length = page.getByRole("slider", { name: "Length of a" });
  const cosine = page.locator(".vector-cos strong");
  const score = page.locator(".vector-formula b").last();
  await expect(score).toHaveText("3.12");
  await page.getByRole("button",{name:"Pin copy"}).click();
  const base = page.getByRole("slider", {name:"Length of b"});
  await base.press("Home");
  await expect(page.locator(".vector-baseline")).toContainText("Only the length of b changed");
  await expect(score).toHaveText("0.78");
  await length.press("End");
  await base.fill("2");
  await expect(score).toHaveText("4.33");
  await expect(cosine).toHaveText("0.87");
  await page.reload();
  await expect(page.locator(".vector-pinned")).toContainText("3.12");
  await page.getByRole("button",{name:/Swap with copy/}).click();
  await expect(length).toHaveValue("1.8");
  await length.press("Home");
  await expect(score).toHaveText("0.00");
  await expect(cosine).toHaveText("undefined");
  await page.getByRole("button",{name:/Reset/}).click();
  await expect(score).toHaveText("3.12");
  await expect(page.locator(".vector-pinned")).toHaveCount(0);
  await page.getByText("Equations & assumptions").click();
  await expect(page.locator(".vector-reference .katex").first()).toBeVisible();
});

test("dragging through perpendicular changes the sign without losing the view", async ({page}) => {
  await page.goto(route);
  const svg = page.locator(".vector-diagram");
  const box = (await svg.boundingBox())!;
  const grip = page.locator(".vector-grip circle").first();
  const start = (await grip.boundingBox())!;
  await page.mouse.move(start.x+start.width/2,start.y+start.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width/2,box.y+box.height*.35,{steps:10});
  await expect(page.locator(".vector-formula b").last()).toHaveText("0.00");
  await page.mouse.move(box.x+box.width*.3,box.y+box.height*.3,{steps:10});
  await page.mouse.up();
  await expect(page.locator(".vector-formula b").last()).toHaveText(/^−/);
  await page.getByText("Check the calculation by components").click();
  await expect(page.locator(".vector-reference").first()).toContainText("vertical component");
});

test("touch and reduced motion in a narrow embed", async ({browser}) => {
  const page = await browser.newPage({hasTouch:true, reducedMotion:"reduce",viewport:{width:390,height:844}});
  await page.goto(`${route}?step=6&embed=1`);
  await expect(page.locator(".vector-nav")).toBeHidden();
  const top = page.locator(".vector-ranks li:first-child");
  await expect(top.nth(0)).toContainText("arch");
  await expect(top.nth(1)).toContainText("line");
  await expect(top.nth(1)).toContainText("0.9990");
  await page.getByRole("button",{name:/Same winner/}).tap();
  await expect(top.nth(0)).toContainText("chord");
  await expect(top.nth(1)).toContainText("chord");
  await page.getByRole("button",{name:"Projection"}).tap();
  await page.getByRole("button",{name:"Right angle"}).tap();
  await expect(page.locator(".vector-formula b").last()).toHaveText("0.00");
  await expect(page).toHaveURL(/embed=1/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.close();
});
