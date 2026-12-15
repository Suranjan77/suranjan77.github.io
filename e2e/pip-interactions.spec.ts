import { expect, test, type Locator, type Page } from "@playwright/test";

async function enter(page: Page, url = "/") {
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
  await page.emulateMedia({reducedMotion:"reduce"});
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

test("on a phone Pip leaves the margin without changing the lesson", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await enter(page,"/atlas/llms/self-attention");
  const reading = page.locator(".lab-reading");
  const before = await reading.textContent();
  const seen = new Set<string>();
  for (let i=0;i<60 && seen.size<2;i++) {
    await page.clock.fastForward(1200);
    const kind = await page.locator(".pip-rover:not(.pip-sibling)").getAttribute("data-ambient");
    if (kind) seen.add(kind);
  }
  expect([...seen].sort()).toEqual(["pocket","visit"]);
  expect(await reading.textContent()).toBe(before);
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(page.locator(".pip-target,.pip-aside")).toHaveCount(0);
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
  await page.clock.runFor(3670);
  await expect(page.locator(".pip-loose-specs")).toBeVisible();
  expect(await page.locator(".pip-spill > ellipse").count()).toBeGreaterThan(12);
  await page.clock.runFor(3200);
  await expect(page.locator(".pip-spill")).toHaveCount(0);
  await expect(page.locator(".pip-rover:not(.pip-sibling)")).toHaveAttribute("data-perch","line");
  await expect(page.locator(".pip-loose-specs,.pip-glass,.pip-target")).toHaveCount(0);
});

test("Pip notices an edit and knows when a selected attention source is masked", async ({page}) => {
  const pet = await enter(page,"/atlas/llms/self-attention");
  await page.getByRole("button",{name:"4 glass"}).click();
  await page.clock.runFor(1590);
  await expect(pet).toHaveAttribute("data-action","shutters");
  await expect(page.locator(".pip-aside")).toContainText(/mask|zero/i);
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
  await expect(page.locator(".pip-aside")).toContainText("Add one layer");
  await expect(rank).toHaveValue(original);
  await noOverlap(page);
  await page.keyboard.press("Escape");
  await add.click();
  await expect(rank).toHaveValue(String(Number(original)+1));
});

test("on short screens the title works even with the plot below the fold", async ({page}) => {
  await page.setViewportSize({width:320,height:640});
  await enter(page);
  await page.clock.fastForward(2100);
  await expect(page.locator(".pip-rover:not(.pip-sibling)")).toHaveAttribute("data-scene","punctuation");
  await page.clock.runFor(5300);
  await expect(page.locator(".pip-ball")).toBeVisible();
  await page.getByRole("link",{name:"Browse all lessons"}).click();
  await expect(page).toHaveURL(/atlas\/?$/);
});

test("in a lesson Pip roams or plays in the figure and stays there instead of returning to the margin", async ({page}) => {
  const pet = await enter(page,"/atlas/linear-algebra/vectors-and-dot-product");
  const reading = page.locator("article").first();
  const before = await reading.innerHTML();
  const home = await centre(pet);
  let roamed = false, furthest = 0;
  for (let i=0;i<180 && !(roamed && furthest>40);i++) {
    await page.clock.fastForward(500);
    roamed ||= ["roam","tinker","projection"].includes(await page.locator(".pip-rover:not(.pip-sibling)").getAttribute("data-scene") ?? "");
    const now = await centre(pet);
    furthest = Math.max(furthest,Math.hypot(now.x-home.x,now.y-home.y));
  }
  expect(roamed).toBe(true);
  expect(furthest).toBeGreaterThan(40);
  expect(await page.evaluate(()=>[scrollY,document.activeElement?.tagName])).toEqual([0,"BODY"]);
  expect(await reading.innerHTML()).toBe(before);
});

test("when Thopa splits, the second drop is inert and they merge back into one", async ({page}) => {
  await page.addInitScript(() => { let n = 0; Math.random = () => .02 + (n++ % 7) / 7 * .1; });
  await enter(page,"/atlas/linear-algebra/vectors-and-dot-product");
  let seen = false;
  for (let i=0;i<120 && !seen;i++) {
    await page.clock.fastForward(500);
    seen = await page.locator(".pip-sibling").count() > 0;
  }
  expect(seen).toBe(true);
  const sibling = page.locator(".pip-sibling");
  await expect(sibling).toHaveAttribute("aria-hidden","true");
  expect(await sibling.evaluate(el => (el as HTMLElement).inert && !el.querySelector("[tabindex],[role]"))).toBe(true);
  for (let i=0;i<40 && await sibling.count();i++) await page.clock.fastForward(500);
  await expect(sibling).toHaveCount(0);
  expect(await page.evaluate(()=>[scrollY,document.activeElement?.tagName])).toEqual([0,"BODY"]);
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

for (const [lesson, name] of [["linear-algebra/vectors-and-dot-product","projection"],["classical-ml/k-nearest-neighbours","neighbours"],["calculus/gradients","descent"],["calculus/gradient-descent-optimisers","optimiser"],["linear-algebra/eigenvectors","eigenline"],["optimisation/simulated-annealing","cooling"],["llms/self-attention","attention"]] as const) {
  test(`Thopa acts out ${name} on the real ${lesson.split("/")[1]} figure without changing it`, async ({page}) => {
    await enter(page,`/atlas/${lesson}`);
    await page.clock.fastForward(1000);
    const article = page.locator("article").first();
    const before = await article.innerHTML();
    let seen = false;
    for (let i=0;i<480 && !seen;i++) {
      await page.clock.fastForward(500);
      seen = await page.locator(".pip-rover:not(.pip-sibling)").getAttribute("data-scene") === name;
    }
    expect(seen).toBe(true);
    for (let i=0;i<40 && await page.locator(".pip-rover:not(.pip-sibling)").getAttribute("data-scene") === name;i++) await page.clock.fastForward(500);
    expect(await article.innerHTML()).toBe(before);
    expect(await page.evaluate(()=>[scrollY,document.activeElement?.tagName])).toEqual([0,"BODY"]);
  });
}

test("Thopa finds props in a figure built from HTML, hopping along the token chips", async ({page}) => {
  await enter(page,"/atlas/llms/tokenisation-bpe");
  await page.evaluate(() => { const fig = document.querySelector("[data-scene-ready]")!; scrollTo({top: fig.getBoundingClientRect().top + scrollY - 90, behavior:"instant"}); });
  const article = page.locator("article").first();
  const before = await article.innerHTML();
  let played = false;
  for (let i=0;i<480 && !played;i++) {
    await page.clock.fastForward(500);
    played = await page.locator(".pip-rover:not(.pip-sibling)").getAttribute("data-scene") === "tinker";
  }
  expect(played).toBe(true);
  for (let i=0;i<40 && await page.locator(".pip-rover:not(.pip-sibling)").getAttribute("data-scene") === "tinker";i++) await page.clock.fastForward(500);
  expect(await article.innerHTML()).toBe(before);
});
