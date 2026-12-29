import { expect, test, type Locator, type Page } from "@playwright/test";

async function enter(page: Page, url = "/") {
  // The subject index sits between the title and plot. Show both for scenes that use both.
  if (url === "/" && page.viewportSize()!.width >= 1200) {
    await page.setViewportSize({ width: 1280, height: 2700 });
  }
  const zero = Date.parse("2026-12-14T12:00:00Z");
  await page.clock.install({time:new Date(zero)});
  await page.clock.pauseAt(new Date(zero + 60000));
  await page.goto(url);
  const pet = page.locator(".pip-rover:not(.pip-sibling) .pip-body");
  await pet.waitFor();
  if (url.startsWith("/atlas/")) await page.locator("[data-scene-ready]").waitFor();
  return pet;
}

async function centre(target: Locator) {
  const r = (await target.boundingBox())!;
  return { x:r.x+r.width/2, y:r.y+r.height/2 };
}

async function noOverlap(page: Page) {
  const target = (await page.locator(".pip-target").boundingBox())!;
  expect(target.width).toBeGreaterThan(12);
  for (const item of [".pip-rover:not(.pip-sibling) .pip-body",".pip-aside"]) {
    const r = (await page.locator(item).boundingBox())!;
    expect(r.x >= 0 && r.y >= 0 && r.x+r.width <= page.viewportSize()!.width+1 && r.y+r.height <= page.viewportSize()!.height+1).toBe(true);
    expect(r.x+r.width<=target.x || r.x>=target.x+target.width || r.y+r.height<=target.y || r.y>=target.y+target.height).toBe(true);
  }
}


/** Thopa follows reduced motion only once the reader has ticked "Keep Thopa still". */
async function keepStill(page: Page) {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.evaluate(() => {
    localStorage.setItem("noise-to-meaning.pip.still", "1");
    window.dispatchEvent(new Event("pip:motion"));
  });
}

test("petting Pip gets a physical reaction, with no chat or menu", async ({page}) => {
  const pet = await enter(page);
  const rover = page.locator(".pip-rover:not(.pip-sibling)");
  await pet.click();
  await expect(pet).toHaveAttribute("data-action","delight");
  await expect(page.locator(".pip-speech,.pip-glass,.pip-aside,.pip-rover :is(button,input,textarea)")).toHaveCount(0);
  await pet.press("Escape");
  await page.clock.fastForward(30000);
  await expect(pet).toHaveAttribute("data-action","sleep");
  await expect(rover).not.toHaveAttribute("data-alive","");
  await pet.press("Enter");
  await expect(rover).toHaveAttribute("data-alive","");
  await keepStill(page);
  await page.clock.fastForward(60000);
  await expect(pet).toHaveAttribute("data-action","idle");
  expect(await pet.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
});

test("the opening short plays by itself and catches the real line with both feet", async ({page}) => {
  const pet = await enter(page);
  const rover = page.locator(".pip-rover:not(.pip-sibling)");
  const before = await page.locator(".bk-frontis").innerHTML();
  await page.clock.fastForward(2100);
  await expect(rover).toHaveAttribute("data-scene","catch");
  await page.clock.runFor(740);
  await expect(page.locator(".pip-ball")).toBeVisible();
  await page.clock.runFor(4900);
  await expect(pet).toHaveAttribute("data-action","swing");
  await expect(pet.locator(".pip-hooks")).toHaveCSS("opacity","1");
  await expect(rover).toHaveAttribute("data-perch","line");
  expect(await page.locator(".bk-frontis").innerHTML()).toBe(before);
});

test("the short reaches the title, splashes and measures a gap without input", async ({page}) => {
  await enter(page);
  const scenes = new Set<string>();
  const effects = new Set<string>();
  for (let i=0;i<240 && (scenes.size<7 || effects.size<3);i++) {
    await page.clock.fastForward(500);
    const [scene, ...seen] = await page.evaluate(() => {
      const stage = document.querySelector<HTMLElement>(".pip-rover:not(.pip-sibling)")!;
      const props = [".pip-spill",".pip-measure"].filter(s=>document.querySelector(s));
      if (stage.dataset.scene==="punctuation" && stage.getBoundingClientRect().x<innerWidth/2 && document.querySelector(".pip-ball")) props.push("title");
      return [stage.dataset.scene || "",...props];
    });
    if (scene) scenes.add(scene);
    seen.forEach(s=>effects.add(s));
  }
  expect([...scenes].sort()).toEqual(["catch","echo","escape","gap","miscalculation","punctuation","tightrope"]);
  expect(effects.size).toBe(3);
  expect(await page.evaluate(()=>[scrollY,document.activeElement?.tagName])).toEqual([0,"BODY"]);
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
  await keepStill(page);
  await expect(page.locator(".pip-ball")).toHaveCount(0);
  await expect(pet).toHaveAttribute("data-action","idle");
  await source.click();
  await expect(page.locator(".pip-aside")).toContainText("signed gap");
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
  await expect(page.locator(".pip-rover:not(.pip-sibling)")).toHaveAttribute("data-perch","edge");
  expect((await centre(pet)).y).toBeGreaterThan(20);
  // Flight time varies with the distance from the top edge to the plot.
  const spectacles = page.locator(".pip-loose-specs");
  for (let i = 0; i < 60 && !(await spectacles.isVisible()); i++) await page.clock.runFor(100);
  await expect(spectacles).toBeVisible();
  expect(await page.locator(".pip-spill > ellipse").count()).toBeGreaterThan(12);
  await page.clock.runFor(3200);
  await expect(page.locator(".pip-spill")).toHaveCount(0);
  await expect(page.locator(".pip-rover:not(.pip-sibling)")).toHaveAttribute("data-perch","line");
  await expect(page.locator(".pip-loose-specs,.pip-glass,.pip-target")).toHaveCount(0);
});

test("on short screens the title works even with the plot below the fold", async ({page}) => {
  await page.setViewportSize({width:320,height:640});
  await enter(page);
  await page.clock.fastForward(2100);
  await expect(page.locator(".pip-rover:not(.pip-sibling)")).toHaveAttribute("data-scene","punctuation");
  // The distance to the full stop depends on the title wrapping and the font.
  const ball = page.locator(".pip-ball");
  for (let i = 0; i < 40 && !(await ball.isVisible()); i++) await page.clock.runFor(200);
  await expect(ball).toBeVisible();
  await page.getByRole("link",{name:"Browse all lessons"}).click();
  await expect(page).toHaveURL(/atlas\/?$/);
});

test("Calmer Thopa is a choice on the About page that lasts for the tab without Memory", async ({page}) => {
  await page.goto("/about");
  const calmer = page.getByLabel(/Calmer Thopa/);
  await expect(calmer).not.toBeChecked();
  await calmer.check();
  await page.reload();
  await expect(page.getByLabel(/Calmer Thopa/)).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem("noise-to-meaning.pip.v1"))).toBeNull();
});

test("in a lesson nothing in the picture moves until the visitor acts", async ({ page }) => {
  await page.goto("/atlas/linear-algebra/vectors-and-dot-product");
  await page.locator("[data-scene-ready]").waitFor();
  await expect(page.locator(".pip-rover, .pip-slot")).toHaveCount(0);
  await expect(page.locator(".ls-figure .th")).toHaveCount(0);
  const picture = page.locator(".ls-figure");
  const before = await picture.innerHTML();
  await page.waitForTimeout(1500);
  expect(await picture.innerHTML()).toBe(before);
  await page.getByRole("slider", { name: "Tip of the red arrow" }).press("ArrowLeft");
  expect(await picture.innerHTML()).not.toBe(before);
});

test("in a lesson Thopa waits beside the task and stays out of the picture", async ({ page }) => {
  await page.goto("/atlas/linear-algebra/vectors-and-dot-product");
  await page.locator("[data-scene-ready]").waitFor();
  await expect(page.locator(".pip-rover, .pip-slot, .ls-figure .th")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ask Thopa for a tip" })).toBeVisible();
});
