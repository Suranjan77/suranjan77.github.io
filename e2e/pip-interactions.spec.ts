import { expect, test, type Locator, type Page } from "@playwright/test";

async function enter(page: Page, url = "/") {
  const zero = Date.parse("2026-12-14T12:00:00Z");
  await page.clock.install({time:new Date(zero)});
  await page.clock.pauseAt(new Date(zero + 60000));
  await page.goto(url);
  const pet = page.locator(".pip-body");
  await pet.waitFor();
  if (url.startsWith("/atlas/")) await page.locator("[data-scene-ready]").waitFor();
  return pet;
}

test("Pip spontaneously cycles through all five tricks inside a phone lesson margin", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const pet = await enter(page,"/atlas/llms/self-attention");
  const rover = page.locator(".pip-rover");
  await expect(rover).toHaveAttribute("data-alive","");
  const bounds = await pet.boundingBox();
  const output = await page.locator(".lab-reading").textContent();
  const url = page.url();
  const moves = new Set<string>();
  const idle = await pet.evaluate(el => el.getAnimations({subtree:true}).map(a => (a as CSSAnimation).animationName));
  expect(idle).toContain("pip-breathe");
  for (let i=0;i<85;i++) {
    await page.clock.fastForward(1000);
    if (!await rover.getAttribute("data-ambient")) continue;
    await expect(rover).toHaveAttribute("data-ambient","pocket");
    moves.add((await pet.getAttribute("data-action"))!);
    expect(await pet.boundingBox()).toEqual(bounds);
    await expect(page.locator(".pip-speech,.pip-glass,.pip-target,.pip-effects path")).toHaveCount(0);
  }
  expect([...moves]).toEqual(expect.arrayContaining(["swing","leap","splat","divide","ball","perform"]));
  expect(await page.locator(".lab-reading").textContent()).toBe(output);
  expect(page.url()).toBe(url);
  expect(await page.evaluate(()=>document.activeElement===document.body && scrollY===0)).toBe(true);
});

test("the spontaneous loop yields to a drag, sleep and reduced motion", async ({page}) => {
  const pet = await enter(page);
  const rover = page.locator(".pip-rover");
  await page.clock.fastForward(5600);
  await expect(rover).toHaveAttribute("data-ambient","plot");
  const slider = page.getByRole("slider",{name:"Tilt the line"});
  const pos = await centre(slider);
  await page.mouse.move(pos.x,pos.y);
  await page.mouse.down();
  await expect(rover).not.toHaveAttribute("data-ambient",/.+/);
  await page.clock.fastForward(30000);
  await expect(rover).not.toHaveAttribute("data-ambient",/.+/);
  await expect(page.locator(".pip-ball,.pip-spill")).toHaveCount(0);
  await page.mouse.up();
  await pet.press("Escape");
  await page.clock.fastForward(60000);
  await expect(pet).toHaveAttribute("data-action","sleep");
  await expect(rover).not.toHaveAttribute("data-alive","");
  await pet.press("Enter");
  await expect(rover).toHaveAttribute("data-alive","");
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.clock.fastForward(60000);
  await expect(pet).toHaveAttribute("data-action","idle");
  expect(await pet.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
});

async function ask(page: Page, text: string) {
  const input = page.getByLabel("Reply to Pip");
  if (!await input.isVisible()) await page.locator(".pip-body").press("Enter");
  await input.fill(text);
  await input.press("Enter");
}

async function centre(target: Locator) {
  const r = (await target.boundingBox())!;
  return { x:r.x+r.width/2, y:r.y+r.height/2 };
}

async function noOverlap(page: Page) {
  const target = (await page.locator(".pip-target").boundingBox())!;
  expect(target.width).toBeGreaterThan(12);
  for (const item of [".pip-body",".pip-speech"]) {
    const r = (await page.locator(item).boundingBox())!;
    expect(r.x >= 0 && r.y >= 0 && r.x+r.width <= page.viewportSize()!.width+1 && r.y+r.height <= page.viewportSize()!.height+1).toBe(true);
    expect(r.x+r.width<=target.x || r.x>=target.x+target.width || r.y+r.height<=target.y || r.y>=target.y+target.height).toBe(true);
  }
}

test("Pip hooks both feet over the live line, splashes, then pulls the ink back together", async ({page}) => {
  const pet = await enter(page);
  const before = await page.locator(".bk-frontis").innerHTML();
  await ask(page,"hang upside down");
  await expect(page.locator(".pip-speech")).toContainText("Feet secure");
  await page.clock.runFor(2300);
  await expect(pet).toHaveAttribute("data-action","swing");
  await expect(pet.locator(".pip-hooks")).toHaveCSS("opacity","1");
  const grip = await page.evaluate(() => {
    const p = document.querySelector(".pip-rover")!.getBoundingClientRect();
    const r = document.querySelector(".bk-prediction")!.getBoundingClientRect();
    const face = document.querySelector(".pip-glasses")!.getBoundingClientRect();
    return {gap: Math.abs(p.y-(r.bottom-r.height*(p.x-r.x)/r.width)), below:face.top>p.y};
  });
  expect(grip.gap).toBeLessThan(1);
  expect(grip.below).toBe(true);
  await page.clock.runFor(3000);
  await expect(pet).toHaveAttribute("data-action","balance");
  await ask(page,"splat");
  await expect(page.locator(".pip-speech")).toContainText("liquid");
  await page.clock.runFor(2250);
  await expect(pet).toHaveAttribute("data-action","splat");
  await expect(page.locator(".pip-loose-specs")).toBeVisible();
  expect(await page.locator(".pip-spill > ellipse").count()).toBeGreaterThan(12);
  await expect(pet.locator(".pip-actor")).toHaveCSS("opacity","0");
  await page.clock.runFor(2400);
  await expect(pet).toHaveAttribute("data-action","balance");
  await expect(pet.locator(".pip-actor")).toHaveCSS("opacity","1");
  await expect(page.locator(".pip-spill,.pip-trail > g")).toHaveCount(0);
  expect(await page.locator(".bk-frontis").innerHTML()).toBe(before);
});

test("the ball starts at the chosen dot and never edits the chart or the tilt", async ({page}) => {
  const pet = await enter(page);
  const plot = page.locator(".bk-frontis svg").first();
  const source = page.locator(".bk-sample").nth(9);
  const origin = await centre(source);
  const before = await plot.innerHTML();
  await source.click();
  await expect(pet).toHaveAttribute("data-action","ball");
  const orb = page.locator(".pip-ball ellipse");
  const at = await centre(orb);
  expect(Math.hypot(at.x-origin.x,at.y-origin.y)).toBeLessThan(1);
  await page.clock.runFor(975);
  const kicked = await centre(orb);
  expect(Math.hypot(kicked.x-at.x,kicked.y-at.y)).toBeGreaterThan(40);
  await page.clock.runFor(3100);
  await expect(page.locator(".pip-ball")).toHaveCount(0);
  expect(await plot.innerHTML()).toBe(before);
  await page.locator(".bk-fit-handle").click();
  await expect(pet).toHaveAttribute("data-action","ball");
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(page.locator(".pip-ball")).toHaveCount(0);
  await expect(pet).toHaveAttribute("data-action","idle");
  await source.click();
  await expect(page.locator(".pip-speech")).toContainText("signed gap");
  expect(await plot.innerHTML()).toBe(before);
});

test("carrying Pip leaks ink, the top edge catches him, and the long fall makes a puddle", async ({page}) => {
  const pet = await enter(page);
  const start = await centre(pet);
  await page.mouse.move(start.x,start.y);
  await page.mouse.down();
  await page.mouse.move(504,5,{steps:14});
  await expect(pet).toHaveAttribute("data-action","held");
  expect(await page.locator(".pip-trail > g").count()).toBeGreaterThan(3);
  await page.mouse.up();
  await page.clock.runFor(1560);
  await expect(pet).toHaveAttribute("data-action","swing");
  await expect(page.locator(".pip-rover")).toHaveAttribute("data-perch","edge");
  expect((await centre(pet)).y).toBeGreaterThan(20);
  await page.clock.runFor(3670);
  await expect(page.locator(".pip-spill")).toBeVisible();
  await page.clock.runFor(3200);
  await expect(pet).toHaveAttribute("data-action","balance");
  await expect(page.locator(".pip-effects path,.pip-glass,.pip-target")).toHaveCount(0);
});

test("Inspect intercepts one tap, preserves a slider, and lets a keyboard user inspect a button", async ({page}) => {
  const pet = await enter(page,"/atlas/probability/maximum-likelihood");
  const width = page.getByRole("slider",{name:/Widen the curve/});
  const before = await width.inputValue();
  const url = page.url();
  await pet.press("Enter");
  await page.getByRole("button",{name:"Inspect",exact:true}).click();
  await expect(page.locator(".pip-glass")).toHaveCount(1);
  const r = (await width.boundingBox())!;
  await page.mouse.click(r.x+r.width*.85,r.y+r.height/2);
  await page.clock.runFor(1500);
  await expect(page.locator(".pip-glass")).toHaveCount(0);
  await expect(page.locator(".pip-speech")).toContainText("is set to");
  await expect(width).toHaveValue(before);
  await noOverlap(page);
  await page.keyboard.press("Escape");
  await expect(page.locator(".pip-target")).toHaveCount(0);
  await ask(page,"inspect");
  await page.locator(".pip-glass").waitFor();
  const button = page.getByRole("button",{name:"Set σ to 2"});
  await button.focus();
  await page.keyboard.press("Enter");
  await page.clock.runFor(1500);
  await expect(page.locator(".pip-speech")).toContainText("Set σ to 2");
  expect(page.url()).toBe(url);
  await page.keyboard.press("Escape");
  await button.click();
  await expect(width).toHaveValue("2");
});

test("Pip notices an edit and knows when a selected attention source is masked", async ({page}) => {
  const pet = await enter(page,"/atlas/llms/self-attention");
  await page.getByRole("slider",{name:"Value x"}).press("End");
  await page.clock.runFor(1500);
  await ask(page,"what changed?");
  await expect(page.locator(".pip-speech")).toContainText("Value x went from 2 to 4");
  await expect(page.locator(".pip-speech")).toContainText("Output (2, 1)");
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"4 glass"}).click();
  await page.clock.runFor(1590);
  await expect(pet).toHaveAttribute("data-action","shutters");
  await pet.press("Enter");
  await expect(page.locator(".pip-speech")).toContainText("Masked");
  await ask(page,"what changed?");
  await expect(page.locator(".pip-speech")).toContainText("weight is zero");
  await expect(page.locator(".pip-speech")).not.toContainText("went from");
});

test("dropping Pip on a lesson control explains it without choosing it", async ({page}) => {
  const pet = await enter(page,"/atlas/linear-algebra/svd-low-rank");
  const add = page.getByRole("button",{name:"Add one layer"});
  const rank = page.getByRole("slider",{name:"Layers kept"});
  const original = await rank.inputValue();
  const from = await centre(pet), to = await centre(add);
  await page.mouse.move(from.x,from.y);
  await page.mouse.down();
  await page.mouse.move(to.x,to.y,{steps:10});
  await expect(page.locator(".pip-target")).toBeVisible();
  await page.mouse.up();
  await page.clock.runFor(1500);
  await expect(page.locator(".pip-speech")).toContainText("Add one layer");
  await expect(rank).toHaveValue(original);
  await noOverlap(page);
  await page.keyboard.press("Escape");
  await add.click();
  await expect(rank).toHaveValue(String(Number(original)+1));
});

test.describe("Pip on a narrow touch screen", () => {
  test.use({viewport:{width:320,height:640},hasTouch:true});
  test("Show me leaves the real control in view and tricks have still equivalents", async ({page}) => {
    await page.emulateMedia({reducedMotion:"reduce"});
    const pet = await enter(page,"/atlas/probability/bayes-rule");
    await pet.tap();
    await page.getByRole("button",{name:"Show me",exact:true}).tap();
    await expect(page.locator(".pip-speech")).toContainText("reference group");
    await noOverlap(page);
    const chosen = page.getByRole("button",{name:"Among affected"});
    await expect(chosen).toHaveAttribute("aria-pressed","false");
    await chosen.tap();
    await expect(chosen).toHaveAttribute("aria-pressed","true");
    await ask(page,"twins");
    await expect(page.locator(".pip-speech")).toContainText("responsible");
    await page.clock.runFor(1100);
    await expect(pet).toHaveAttribute("data-action","divide");
    await expect(pet.locator(".pip-twin")).toBeVisible();
    expect(await pet.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
    await page.clock.runFor(60000);
    await expect(pet).toHaveAttribute("data-action","idle");
    await expect(page.locator(".pip-effects path,.pip-glass,.pip-target")).toHaveCount(0);
  });
});
