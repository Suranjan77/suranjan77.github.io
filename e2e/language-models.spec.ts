import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, contextOptions: { reducedMotion: "reduce" } });

test("BPE shows overlapping seams, merge history and out-of-sample encoding", async ({page}) => {
  await page.goto("/atlas/llms/tokenisation-bpe?embed=1");
  await page.getByRole("button", {name:"Try aaaa"}).tap();
  await expect(page.locator(".bpe-count")).toHaveCount(3);
  await expect(page.locator(".bpe-join")).toHaveText(["∪","×","∪"]);
  await page.getByLabel("Apply these rules to new text").fill("aaaa zz");
  await page.getByRole("button", {name:"Merge a + a", exact:true}).tap();
  await page.reload();
  expect(new URL(page.url()).searchParams.has("sample")).toBe(false);
  expect(new URL(page.url()).hash).toContain("sample=aaaa+zz");
  await expect(page.locator(".bpe-piece")).toHaveText(["aa","aa","␣","z","z"]);
  await page.getByRole("button",{name:"Undo merge"}).press("Enter");
  await expect(page.locator(".bpe-count")).toHaveCount(3);
  await page.getByRole("button",{name:"Reset",exact:true}).tap();
  await expect(page.getByLabel(/Training text/)).toHaveValue("low low lower");
  await expect(page).toHaveURL(/embed=1/);
});

test("embedding rotation changes screen length while keeping row products fixed", async ({page}) => {
  await page.goto("/atlas/llms/embeddings");
  const result = page.locator(".nb-reading");
  await expect(result).toContainText("Projected distance 0. Original distance 2");
  await page.getByRole("button",{name:"xz plane"}).tap();
  await expect(result).toContainText("Projected distance 2. Original distance 2");
  await expect(result).toContainText("cosine is 0");
  await page.getByRole("button",{name:"Compare zero"}).tap();
  await expect(result).toContainText("cosine is undefined");
});

test("RoPE preserves independent softmax rows under a shared shift", async ({page}) => {
  await page.goto("/atlas/llms/multi-head-positional");
  const table = page.locator(".nb-visual table");
  const initial = await table.innerText();
  await page.getByRole("slider",{name:"Shift every position"}).press("ArrowRight");
  await expect(page).toHaveURL(/v.shift=1/);
  expect(await table.innerText()).toBe(initial);
  await page.getByRole("slider",{name:/Move only key/}).press("ArrowRight");
  await expect(page.locator(".nb-visual")).toContainText("90° · dot 0");
  await expect(page.locator(".nb-visual")).toContainText("180° · dot -1");
  expect(await table.innerText()).not.toBe(initial);
});

test("only cross-row attention propagates a future token into earlier rows", async ({page}) => {
  await page.goto("/atlas/llms/transformer-block");
  const result = page.locator(".nb-reading");
  await page.getByRole("button",{name:"Add one to the original"}).tap();
  await expect(result).toContainText("Output changed for C.");
  await page.getByRole("button",{name:"All tokens"}).tap();
  await expect(result).toContainText("Output changed for A, B, C.");
  await page.getByRole("button",{name:"Attention on"}).tap();
  await expect(result).toContainText("Output changed for C.");
});

test("padding stays outside the mean and an empty mask has no perplexity", async ({page}) => {
  await page.goto("/atlas/llms/next-token-training");
  await page.getByRole("button",{name:"Set to ¼"}).tap();
  await expect(page.locator(".nb-visual")).toContainText("0.231 nats per target");
  const result = page.locator(".nb-reading");
  const before = await result.innerText();
  await page.getByRole("button",{name:"Extra padding"}).tap();
  expect(await result.innerText()).toBe(before);
  await page.getByRole("button",{name:"Ignore all targets"}).tap();
  await expect(result).toContainText("No target");
});

test("a cutoff reuses the draw and undo restores the previous distribution after reload", async ({page}) => {
  await page.goto("/atlas/llms/sampling-and-decoding?step=2");
  const result = page.locator(".nb-reading");
  await expect(result).toContainText("Next token · sky");
  const draw = page.getByRole("spinbutton", {name:"Draw"});
  await draw.fill("0.625");
  await draw.press("Enter");
  await expect(result).toContainText("Next token · sun");
  const previous = await result.innerText();
  await page.getByRole("button",{name:"Append sun"}).tap();
  await page.reload();
  await page.getByRole("button",{name:"Undo append"}).tap();
  await expect(result).toHaveText(previous);
  await page.getByRole("slider",{name:"Temperature"}).press("Home");
  await expect(draw).toHaveCount(0);
  await expect(result).toContainText("Greedy selection");
});

test("the policy comparison crosses zero with unchanged KL and survives copy as embed", async ({page, context}) => {
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  await page.goto("/atlas/llms/rlhf");
  const chart = page.locator(".nb-visual");
  await expect(chart).toContainText("Net change0.107");
  await expect(page.locator(".nb-reading")).toContainText("KL 0.193");
  await page.getByRole("button", {name:"β = 2"}).press("Enter");
  await expect(chart).toContainText("Net change-0.085");
  await expect(page.locator(".nb-reading")).toContainText("KL 0.193");
  await page.getByRole("button",{name:"Copy embed code"}).click();
  const src = await page.evaluate(async () => {
    const doc = new DOMParser().parseFromString(await navigator.clipboard.readText(), "text/html");
    return doc.querySelector("iframe")?.src;
  });
  expect(src).toContain("embed=1");
  await page.goto(src!);
  await expect(chart).toContainText("Net change-0.085");
  await expect(page.locator(".nb-nav")).toBeHidden();
  await page.getByRole("button",{name:"Reset",exact:true}).tap();
  await expect(chart).toContainText("Net change0.107");
});
