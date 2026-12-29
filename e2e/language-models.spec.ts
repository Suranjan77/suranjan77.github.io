import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, contextOptions: { reducedMotion: "reduce" } });

const bench = ".ls";
/** The one short result under the picture. */
const says = (page: Page) => page.locator(".ls-says");
/** Open a page and wait until it answers to keys and taps. */
const visit = async (page: Page, url: string) => {
  await page.goto(url);
  await expect(page.locator("[data-scene-ready=true]")).toBeVisible();
};
const open = (page: Page, name: string) => page.locator("summary", { hasText: name }).first().tap();

test("BPE shows overlapping pairs, undo and new text cut with the learnt rules", async ({ page }) => {
  await visit(page, "/atlas/llms/tokenisation-bpe?embed=1");
  await page.getByRole("button", { name: "Try aaaa" }).tap();
  await expect(page.getByRole("button", { name: /^Gap after letter/ })).toHaveCount(3);
  await page.getByRole("button", { name: /^Gap after letter 2/ }).press("Enter");
  await expect(says(page)).toContainText("counted 3 times, but only 2 can be glued");
  await open(page, "Use the glue rules on other text");
  await page.getByLabel("New text, cut with those rules").fill("aaaa zz");
  await page.getByRole("button", { name: "Glue a + a", exact: true }).tap();
  await page.reload();
  expect(new URL(page.url()).searchParams.has("sample")).toBe(false);
  expect(new URL(page.url()).hash).toContain("sample=aaaa+zz");
  await open(page, "Use the glue rules on other text");
  await expect(page.getByRole("list", { name: "Pieces of the new text" }).getByRole("listitem")).toHaveText(["aa", "aa", "␣", "z", "z"]);
  await page.getByRole("button", { name: "Undo", exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: /^Gap after letter/ })).toHaveCount(3);
  await page.getByRole("button", { name: "Reset", exact: true }).tap();
  await expect(page.getByLabel("Text the rules are learnt from")).toHaveValue("low low lower");
  await expect(page).toHaveURL(/embed=1/);
});

test("walking round the room changes how far apart words look, not how far apart they are", async ({ page }) => {
  await visit(page, "/atlas/llms/embeddings");
  await expect(says(page)).toContainText("the same spot");
  await expect(says(page)).toContainText("they are 2 steps apart");
  for (let i = 0; i < 18; i++) await page.getByRole("slider", { name: "Where you stand" }).press("ArrowRight");
  await expect(says(page)).toContainText("look 2 steps apart");
  await expect(says(page)).toContainText("they are 2 steps apart");
  await open(page, "Find the closest word");
  await expect(page.getByRole("button", { name: "blank none" })).toBeVisible();
});

test("words in front leave both readers' shares alone, but moving one word does not", async ({ page }) => {
  await visit(page, "/atlas/llms/multi-head-positional");
  await open(page, "See the working");
  const shares = () => page.locator(`${bench} table td:last-child`).allInnerTexts();
  const initial = await shares();
  expect(initial).toHaveLength(8);
  await page.getByRole("button", { name: "Put a word in front" }).tap();
  await expect(page).toHaveURL(/v.shift=1/);
  expect(await shares()).toEqual(initial);
  await page.getByRole("slider", { name: "Place of the word chase" }).press("ArrowDown");
  await expect(page).toHaveURL(/v.gap=4/);
  expect(await shares()).not.toEqual(initial);
});

test("only mixing carries later news to earlier words", async ({ page }) => {
  await visit(page, "/atlas/llms/transformer-block");
  await page.getByRole("button", { name: "Change sat to ran" }).press("Enter");
  await expect(says(page)).toContainText("Only “ran” came out different");
  await page.getByRole("button", { name: "Let words hear later ones" }).tap();
  await expect(says(page)).toContainText("All three floors came out different");
  await open(page, "More to change");
  await page.getByRole("button", { name: "Mixing on" }).tap();
  await expect(says(page)).toContainText("Only “ran” came out different");
});

test("blanks stay outside the average and no counted word means no average", async ({ page }) => {
  await visit(page, "/atlas/llms/next-token-training");
  const uncover = page.getByRole("button", { name: "Uncover the next word" }).last();
  await uncover.tap();
  await uncover.tap();
  await expect(uncover).toBeDisabled();
  await expect(says(page)).toContainText("The average cost is 1.69");
  await open(page, "More to change");
  await page.getByRole("button", { name: "Add blanks after the end" }).tap();
  await expect(says(page)).toContainText("The average cost is 1.69");
  await page.getByRole("button", { name: "Count no words" }).tap();
  await expect(says(page)).toContainText("No word is counted");
  await open(page, "See the working");
  await expect(page.locator(bench)).toContainText("there is no average");
});

test("a cutoff keeps the spot, and taking a word back restores it after a reload", async ({ page }) => {
  await visit(page, "/atlas/llms/sampling-and-decoding?step=2");
  await expect(says(page)).toContainText("The pin is on sky");
  await expect(says(page)).toContainText("this spot was “sun”");
  await open(page, "More to change");
  const spot = page.getByRole("spinbutton", { name: "Exact spot" });
  await spot.fill("0.625");
  await spot.press("Enter");
  await expect(says(page)).toContainText("The pin is on sun");
  const before = await says(page).innerText();
  await page.getByRole("button", { name: "Keep “sun” and go on" }).tap();
  await page.reload();
  await page.getByRole("button", { name: "Take back a word" }).tap();
  await expect(says(page)).toHaveText(before);
  await page.getByRole("slider", { name: "Temperature" }).press("Home");
  await expect(page.getByRole("slider", { name: "Place of the pin" })).toHaveCount(0);
  await expect(says(page)).toContainText("At temperature 0 nothing is left to chance");
});

test("a stronger leash turns the same move into a loss, and the view survives copy as embed", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await visit(page, "/atlas/llms/rlhf?step=1");
  await expect(says(page)).toContainText("worth 0.30 more");
  await expect(says(page)).toContainText("takes back 0.19");
  await expect(says(page)).toContainText("better than staying put");
  await visit(page, "/atlas/llms/rlhf?step=2");
  await expect(says(page)).toContainText("worth 0.30 more");
  await expect(says(page)).toContainText("takes back 0.39");
  await expect(says(page)).toContainText("worse than staying put");
  await page.getByRole("button", { name: "Copy embed code" }).click();
  const src = await page.evaluate(async () => {
    const doc = new DOMParser().parseFromString(await navigator.clipboard.readText(), "text/html");
    return doc.querySelector("iframe")?.src;
  });
  expect(src).toContain("embed=1");
  await visit(page, src!);
  await expect(says(page)).toContainText("worse than staying put");
  await expect(page.locator(".nb-nav")).toBeHidden();
  await page.getByRole("button", { name: "Reset", exact: true }).tap();
  await expect(says(page)).toContainText("pull equally hard");
});
