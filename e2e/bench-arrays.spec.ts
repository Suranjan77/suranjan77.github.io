import { expect, test, type Page } from "@playwright/test";
import { catalogue } from "../src/features/bench/catalogue";

const lesson = Object.values(catalogue).find(item => item.slug === "arrays")!;

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const part = (page: Page) => page.locator(".bn-part");
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
async function hint(page: Page) {
  await page.getByText("Hint 3: one whole way").click();
  await button(page, "Put it in my program").click();
  await button(page, "Run it").click();
}

for (const width of [1366, 375]) {
  test(`arrays at ${width}: trace, repair, budget and defend`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 800 });
    if (width < 400) await page.emulateMedia({ reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const hosts = new Set<string>();
    page.on("request", r => { if (r.url().startsWith("http")) hosts.add(new URL(r.url()).host); });
    await page.goto("/atlas/data-structures/arrays");
    const open = async (name: string) => {
      const at = lesson.parts.findIndex(p => p[1] === name);
      let stage = 0;
      for (let left = at; left >= lesson.chapters[stage][1]; stage++) left -= lesson.chapters[stage][1];
      await button(page, `Stage ${stage + 1}: ${lesson.chapters[stage][0]}`).click();
      const activity = page.getByRole("region", { name, exact: true });
      // A stage opens on its first step.
      if (lesson.parts[at][0] !== lesson.parts[lesson.chapters.slice(0, stage).reduce((sum, c) => sum + c[1], 0)][0]) await button(page, name).click();
      await expect(activity).toBeVisible();
      if (width >= 400) await expect(activity).toBeFocused();
    };
    await fits(page);
    await expect(part(page).getByRole("paragraph")).toContainText([
      /stopwatch.*0:00 to 1:00.*43 steps/,
      /array.*index/,
      "Select the box for the second minute (1:00 to 2:00)",
    ]);
    await button(page, "Index 2, 51 steps").press("Enter");
    await expect(part(page)).toContainText("51 steps for minute 3");
    await button(page, "Index 1, 35 steps").click();
    await expect(part(page)).toContainText("steps[1] gives 35");
    await button(page, "Next question").click();
    await button(page, "Index 3, 47 steps").click();
    await button(page, "Next question").click();
    await button(page, "Index 2, 51 steps").click();
    await expect(part(page)).toContainText("steps[2] gives 51");
    await button(page, "Next step From minute to index").press("Enter");
    await expect(part(page)).toBeFocused();
    await button(page, "Run it").click();
    await expect(part(page)).toContainText("Line 2 still has a gap");
    const editor = page.locator(".bn-editor textarea");
    await editor.fill((await editor.inputValue()).replace("____", "0"));
    await button(page, "Run it").click();
    await expect(part(page)).toContainText("Minute 1 returned 35");
    await expect(part(page)).toContainText("Edit the index calculation so minute 1 reads slot 0");
    await expect(part(page).getByRole("row", { name: "Minute 1 43 steps 35" })).toBeVisible();
    await hint(page);
    await expect(part(page)).toContainText("All four counts match");
    await fits(page);
    await open("Move to a bigger block");
    for (let i = 0; i < 15; i++) {
      if (i === 4) {
        await button(page, "Try switching now").click();
        await expect(part(page)).toContainText("I lose b.");
      }
      await part(page).getByRole("button").first().press("Enter");
    }
    await expect(part(page)).toContainText("Copies 6");
    await fits(page);
    await open("Find the lost letter");
    await button(page, "Run it").click();
    await expect(part(page)).toContainText("After adding c");
    await expect(part(page).getByRole("row", { name: "Add c a b c in order · · c ·" })).toBeVisible();
    await expect(part(page)).toContainText("fill the first size slots");
    await hint(page);
    await expect(part(page)).toContainText("a b c d e · · ·");
    await open("Two names, one list");
    for (const radio of await page.getByRole("radio", { name: "4" }).all()) await radio.check();
    await button(page, "Run both").click();
    await expect(part(page)).toContainText("Now a[0] is 9");
    await expect(part(page)).toContainText("Now a[0] is 4");
    await expect(part(page)).toContainText("Both arrows lead to one list");
    await expect(part(page)).toContainText("Each arrow leads to a different list");
    await fits(page);
    await open("Sketch the copying");
    await page.getByLabel("1,000 appends").fill("10000");
    await button(page, "Show actual copies").click();
    await expect(part(page)).toContainText("31,248");
    await expect(part(page)).toContainText("21,248 copies below the actual count");
    await fits(page);
    await open("Choose the rule");
    for (const rule of ["+16", "+1,000", "×2", "×3"]) {
      await button(page, rule).click();
      await expect(part(page)).toContainText(rule.startsWith("+") ? "exceeds a budget" : "fits both budgets");
    }
    await page.getByText("Compare at 1,297").click();
    await expect(part(page)).toContainText("2,591 empty");
    await expect(part(page)).toContainText("it failed the space limit here");
    await fits(page);
    await open("Plan a longer hike");
    await page.getByRole("radio", { name: /Double/ }).check();
    await page.getByLabel("Your answer").fill("16,383 spare.");
    await button(page, "Next objection").click();
    await page.getByLabel("Your answer").fill("16,384 copies.");
    await fits(page);
    await page.reload();
    await expect(page.getByLabel("Your answer")).toHaveValue("16,383 spare.");
    const saved = page.waitForEvent("download");
    await button(page, "Save my work").click();
    const text = await (await saved).createReadStream().then(stream => stream.toArray()).then(chunks => Buffer.concat(chunks).toString());
    for (const value of ["steps[2] gives 51", "def grow", "6 copies", "16,383 spare.", "16,384 copies."]) expect(text).toContain(value);
    page.once("dialog", dialog => dialog.accept());
    await button(page, "Clear the page").click();
    await expect(part(page)).toContainText("Select the box for the second minute");
    expect(errors).toEqual([]);
    expect([...hosts]).toEqual([new URL(page.url()).host]);
  });
}

test("keyboard users can choose a part, go back and recover their sketch", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/bench");
  await page.locator("#lessons").getByRole("link", { name: "Arrays and dynamic arrays" }).click();
  await button(page, "Stage 4: Copy less").press("Enter");
  await expect(page.getByRole("region", { name: "Sketch the copying" })).toBeVisible();
  await page.getByLabel("250 appends").fill("800");
  await button(page, "Next step Choose the rule").press("Enter");
  await page.goBack();
  await expect(page.getByLabel("250 appends")).toHaveValue("800");
});

test("direct link runs the broken grow program without visiting the other parts", async ({ page }) => {
  await page.goto("/atlas/data-structures/arrays#lost");
  await button(page, "Run it").click();
  await expect(part(page)).toContainText("After adding c");
});
