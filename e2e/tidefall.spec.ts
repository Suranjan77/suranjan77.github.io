import { expect, test } from "@playwright/test";
import { topics } from "../src/content/library";

for (const width of [320, 390, 1366]) {
  test(`Tidefall landmarks and keyboard route at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const enter = page.getByRole("button", { name: "Switch to Tidefall" });
    const regions = page.getByRole("navigation", { name: "Explore subjects" });
    await expect(regions).toBeHidden();
    await enter.press("Enter");
    await expect(page.getByRole("button", { name: "Explore on foot" })).toBeVisible();
    await expect(regions).toBeVisible();
    const signs = regions.getByRole("link");
    await expect(signs).toHaveCount(5);
    await expect(page.locator(".tf-scene")).toHaveAttribute("data-ready", "");
    for (const sign of await signs.all()) {
      const box = await sign.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      await sign.click({ trial: true });
    }
    await expect(page.getByRole("button", { name: /map animation/ })).toBeHidden();
    // The game has the window to itself. The site's own pages keep their bar.
    await expect(page.locator(".site-header")).toBeHidden();
    await expect(page.locator(".site-footer")).toBeHidden();
    await expect(page.getByRole("button", { name: "Switch to Notebook" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
    await page.goto("/atlas?subject=maths");
    await expect(page.locator(".site-header")).toBeVisible();
    await expect(page.getByRole("radio", { name: "Maths" })).toBeChecked();
    await page.getByRole("link", { name: "Linear algebra", exact: true }).first().press("Enter");
    await page.getByRole("link", { name: /Eigenvectors/i }).first().press("Enter");
    await expect(page).toHaveURL(/linear-algebra\/eigenvectors$/);
    await expect(page.getByRole("button", { name: "Switch to Notebook" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("switching keeps the computed shelf, share URL and controls, and embeds stay plain", async ({ page }) => {
  await page.goto("/atlas/data-structures/hash-tables?step=1");
  const reading = page.getByRole("group", { name: /code 5410 belongs/ });
  await expect(reading).toHaveAccessibleName(/shelf 0, which holds 8/);
  const enter = page.getByRole("button", { name: "Switch to Tidefall" });
  await enter.click();
  await expect(page).toHaveURL(/\?step=1$/);
  // The painted picture words the same reading differently.
  const painted = page.getByRole("group", { name: /^Look for 5410/ });
  await expect(painted).toHaveAccessibleName(/Bay 0\. Found 5410 after 8 labels\. Largest stack 8/);
  const multiplier = page.getByRole("slider", { name: /multiply by/ });
  await page.getByRole("slider", { name: "Multiplier", exact: true }).press("ArrowRight");
  await expect(painted).toHaveAccessibleName(/Bay 8\..*Largest stack 2/);
  await expect(page).toHaveURL(/v.times=2/);
  const address = page.url();
  await page.getByRole("button", { name: "Switch to Notebook" }).click();
  await expect(multiplier).toHaveValue("2");
  expect(page.url()).toBe(address);
  await enter.click();
  await page.goto(address + "&embed=1");
  await expect(page.locator(".site-header")).toBeHidden();
  await expect(page.locator("html")).not.toHaveAttribute("data-tidefall");
  await expect(multiplier).toHaveValue("2");
});

test("the map and Places lead to an unlocked lesson by keyboard", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("tidefall", "on"));
  await page.goto("/");
  await page.getByRole("button", { name: "Explore on foot" }).press("Enter");
  await expect(page.locator(".tf-entry")).toContainText("Self-attention");
  await page.getByRole("button", { name: "Map", exact: true }).press("Enter");
  await page.getByRole("button", { name: /Travel to Star Heights/ }).press("Enter");
  await expect(page.locator(".tf-location")).toHaveText("Star Heights");
  await page.getByRole("button", { name: "Places", exact: true }).press("Enter");
  const list = page.getByRole("dialog", { name: "Places" });
  await expect(list.getByRole("link")).toHaveCount(topics.flatMap(t => t.lessons).length);
  await list.getByRole("button", { name: /Travel to Chain rule/ }).press("Enter");
  await expect(page.locator(".tf-entry")).toBeVisible();
  await page.keyboard.press("e");
  await expect(page).toHaveURL(/calculus\/chain-rule-computational-graphs$/);
  await page.goBack();
  await expect(page.locator(".tf-entry")).toHaveText(/Chain rule/);
});

test("the map can be stopped and replayed", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to Tidefall" }).click();
  await expect(page.getByRole("button", { name: "Explore on foot" })).toBeVisible();
  const pause = page.getByRole("button", { name: "Pause map animation" });
  await pause.click();
  const canvas = page.locator(".tf-scene canvas");
  await canvas.evaluate(node => {
    const gl = (node as HTMLCanvasElement).getContext("webgl2")!;
    const draw = gl.drawArraysInstanced.bind(gl);
    let frames = 0;
    gl.drawArraysInstanced = (...args) => {
      node.setAttribute("data-draws", String(++frames));
      draw(...args);
    };
  });
  await page.waitForTimeout(180);
  expect(await canvas.getAttribute("data-draws")).toBeNull();
  await page.getByRole("button", { name: "Play map animation" }).click();
  await expect(canvas).toHaveAttribute("data-draws", /\d+/);
  await pause.click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Play map animation" })).toBeVisible();
});

for (const topic of topics) {
  test(`every ${topic.id} lesson has a working Tidefall picture`, async ({ page }) => {
    test.setTimeout(20_000 * topic.lessons.length);
    const failures: string[] = [];
    page.on("pageerror", e => failures.push(e.message));
    page.on("console", m => { if (m.type() === "error") failures.push(m.text()); });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => sessionStorage.setItem("tidefall", "on"));
    for (const { href, title } of topic.lessons) {
      await test.step(title, async () => {
        await page.goto(href);
        const scene = page.locator(".scene").first();
        await expect(scene).toHaveAttribute("data-ready", "true", { timeout: 15_000 });
        // Blood's marks reached the page as real places inside the picture
        expect(await scene.locator("svg.tide").evaluate(svg => svg.childElementCount > 0 && !/NaN|Infinity|undefined/.test(svg.innerHTML))).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        expect(failures).toEqual([]);
      });
    }
  });
}

test("one push moves the machine, the words and the link together", async ({ page }) => {
  await page.goto("/atlas/calculus/chain-rule-computational-graphs");
  await page.getByRole("button", { name: "Switch to Tidefall" }).click();
  const push = page.getByRole("slider", { name: "Push on x" }), clip = page.getByRole("slider", { name: /Red clip/ });
  await expect(push).toHaveAttribute("aria-valuetext", "level");
  await push.press("Shift+ArrowUp");
  await expect(page.getByRole("status").filter({ hasText: "cancel" })).toBeVisible();
  const before = (await push.boundingBox())!.y;
  await push.press("Shift+ArrowUp");
  await expect.poll(async () => (await push.boundingBox())!.y).toBeLessThan(before);
  await clip.press("Shift+ArrowRight");
  await expect(page).toHaveURL(/v.x=-1/);
  await expect(page.getByRole("status").filter({ hasText: "Together" })).toBeVisible();
  const address = page.url();
  await page.getByRole("button", { name: "Switch to Notebook" }).click();
  await expect(page.locator(".scene")).toHaveCount(0);
  expect(page.url()).toBe(address);
});

test("a scene that cannot load gives way to the Notebook picture", async ({ page }) => {
  await page.route("**/tidefall/lessons/*.wasm", route => route.abort());
  await page.goto("/atlas/calculus/chain-rule-computational-graphs");
  await page.getByRole("button", { name: "Switch to Tidefall" }).click();
  await expect(page.locator(".scene")).toHaveCount(0);
  await expect(page.getByRole("group", { name: /Two routes from x to the total/ })).toBeVisible();
  await page.getByRole("button", { name: "Send the nudge" }).click();
  await expect(page).toHaveURL(/v.at=1/);
});

test("a direct shore visit leads to the painted balance, Back returns to the landing", async ({page}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => sessionStorage.setItem("tidefall", "on"));
  await page.goto("/?at=self-attention");
  const landing = page.getByRole("link", { name: /Self-attention Enter/ });
  await expect(landing).toBeVisible();
  await landing.press("Enter");
  await expect(page.locator(".att-balance .scene")).toHaveAttribute("data-ready", "true", { timeout: 15_000 });
  const rain = page.getByRole("slider", { name: "Move Rain" });
  await rain.press("Shift+ArrowRight");
  await expect(page.locator(".ls-says")).toContainText("(1.5, 1)");
  await page.goBack();
  await expect(page.locator(".tf-entry")).toContainText("Self-attention");
});

test("a landmark on the title starts the game in its country", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => sessionStorage.setItem("tidefall", "on"));
  await page.goto("/");
  await page.getByRole("navigation", { name: "Explore subjects" }).getByRole("link", { name: /^Maths/ }).press("Enter");
  await expect(page.locator(".tf-hud")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".tf-entry")).toContainText("Distributions");
});

test("the dragon comes when called, carries its rider, lands and lets them off", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => sessionStorage.setItem("tidefall", "on"));
  await page.goto("/?at=arrays");
  const dragon = page.locator(".tf-flight:not(.tf-ferry)");
  await expect(dragon).toContainText("Call dragon", { timeout: 15_000 });
  await dragon.click();
  await expect(dragon).toContainText("Climb on");
  await page.keyboard.press("f");
  const land = page.getByRole("button", { name: /Land dragon/ });
  await expect(land).toBeVisible();
  await expect(dragon).toHaveCount(0);
  await land.click();
  await expect(dragon).toContainText("Climb on");
});

test("the boat waits at the bank, is boarded and left again", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => sessionStorage.setItem("tidefall", "on"));
  await page.goto("/?at=self-attention");
  await page.getByRole("button", { name: /Board boat/ }).click({ timeout: 15_000 });
  await page.getByRole("button", { name: /Go ashore/ }).click();
  await expect(page.getByRole("button", { name: /Board boat/ })).toBeVisible();
});

test("the journey through the portal ends in the world, and a key cuts it short", async ({ page }) => {
  await page.goto("/atlas");
  await page.getByRole("button", { name: "Switch to Tidefall" }).click();
  await expect(page.locator(".tf-portal")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-tidefall", "");
  await page.keyboard.press("Escape");
  await expect(page.locator(".tf-portal")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute("data-tf-travel");
  expect(await page.locator("#main-content").evaluate(e => e.style.transform)).toBe("");
});

test("the evening comes at the press of a button, and the day comes back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => sessionStorage.setItem("tidefall", "on"));
  await page.goto("/?at=counting-work");
  await page.getByRole("button", { name: "Bring the evening" }).click({ timeout: 15_000 });
  await page.getByRole("button", { name: "Bring back the day" }).click();
  await expect(page.getByRole("button", { name: "Bring the evening" })).toBeVisible();
});

test("a lesson shows one way back: its topic normally, the world in Tidefall", async ({ page }) => {
  const links = page.locator(".to-world:visible, .to-topic:visible");
  const lessons = ["/atlas/data-structures/arrays", "/atlas/linear-algebra/matrices-as-transformations"];
  for (const lesson of lessons) {
    await page.goto(lesson);
    await expect(links).toHaveCount(1);
    await expect(links).toHaveClass("to-topic");
  }
  await page.evaluate(() => sessionStorage.setItem("tidefall", "on"));
  for (const lesson of lessons) {
    await page.goto(lesson);
    await expect(links).toHaveCount(1);
    await expect(links).toHaveClass("to-world");
  }
});
