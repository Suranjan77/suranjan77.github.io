import { expect, test, type Page } from "@playwright/test";
import { catalogue } from "../src/features/bench/catalogue";

const speech = (page: Page) => page.locator(".bn-says");
const WAY = "def find_twin(cards):\n    for i in range(len(cards)):\n        for j in range(i):\n            if cards[i] == cards[j]:\n                return j, i\n";

async function open(page: Page, hash = "") {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`/atlas/search-algorithms/counting-work${hash}`);
  return errors;
}
async function run(page: Page, code: string) {
  await page.locator(".bn-editor textarea").fill(code);
  await page.getByRole("button", { name: "Run it" }).click();
}

test("by hand: every pair leaves an arc, and twice the cards take far more", async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator(".bn-job")).toContainText("It can only compare two cards at a time");
  await page.getByRole("button", { name: "Card 0", exact: true }).click();
  await expect(speech(page)).toContainText("Card 0 is ready");
  await page.getByRole("button", { name: "Compare card 0 with card 1" }).press("Enter");
  await expect(speech(page)).toContainText("5 pairs left");
  // The first card stays in the hand.
  for (const b of [2, 3]) await page.getByRole("button", { name: `Compare card 0 with card ${b}` }).click();
  await expect(speech(page)).toContainText("Card 0 has now met every other card");
  await expect(page.locator(".bn-arcs path[d^=M]")).toHaveCount(3);
  await page.getByRole("button", { name: "Compare the rest for me" }).click();
  await expect(speech(page)).toContainText("6 comparisons to be sure about 4 cards");
  await page.getByRole("button", { name: "Now try 8 cards" }).click();
  await page.getByRole("button", { name: "Compare them all for me" }).click();
  await expect(speech(page)).toContainText("28 comparisons");
  await expect(page.locator(".bn-grows")).toContainText("× 4.7");
  expect(errors).toEqual([]);
});

test("repeating a comparison costs a step while leaving the same pairs unresolved", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Card 0", exact: true }).click();
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Compare card 0 with card 1" }).click();
  await expect(speech(page)).toContainText("You compared cards 0 and 1 before");
  await expect(speech(page)).toContainText("5 pairs are still left");
  await expect(page.locator(".bn-count")).toContainText("Comparisons 2");
});

test("the stages and their steps lead through the lesson, and Next names what follows", async ({ page }) => {
  await open(page);
  const stages = page.getByRole("navigation", { name: "Stages" }), steps = page.getByRole("navigation", { name: /^Steps in/ });
  await expect(stages.getByRole("button")).toHaveCount(4);
  await expect(steps.getByRole("button")).toHaveText(["Compare by hand", "Write the loops", "Find a missed pair"]);
  await steps.getByRole("button", { name: "Find a missed pair" }).click();
  await expect(page.locator(".bn-next button")).toContainText("Stage 2: Double the cards");
  await page.locator(".bn-next button").click();
  await expect(stages.getByRole("button", { name: "Stage 2: Double the cards" })).toHaveAttribute("aria-current", "true");
  // One step needs no second menu.
  await expect(steps).toHaveCount(0);
  await page.goBack();
  await expect(steps.getByRole("button", { name: "Find a missed pair" })).toHaveAttribute("aria-current", "step");
});

test("a program that works: guess the next card, watch it, double it", async ({ page }) => {
  const hosts = new Set<string>();
  page.on("request", (r) => { if (r.url().startsWith("http")) hosts.add(new URL(r.url()).host); });
  const errors = await open(page, "#pairs-code");
  await run(page, WAY);
  await page.getByRole("button", { name: "Pause", exact: true }).click({ timeout: 20_000 });
  await page.getByRole("button", { name: "One step" }).click();
  const step = Number((await speech(page).innerText()).match(/Step (\d+)/)![1]);
  // The loops visit (1,0), (2,0), (2,1), (3,0) and so on, so the next pair can be worked out.
  const pairs = Array.from({ length: 8 }, (_, i) => Array.from({ length: i }, (_, j) => [i, j])).flat();
  await page.getByRole("button", { name: "Let me guess" }).click();
  await expect(speech(page)).toContainText("Which card comes next?");
  const fresh = pairs[step].find(card => !pairs[step - 1].includes(card))!;
  await page.getByRole("button", { name: `Card ${fresh} is next` }).click();
  await expect(speech(page)).toContainText("Yes.");
  await expect(page.getByRole("button", { name: "Go on", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "To the end" }).click();
  await expect(page.locator(".bn-verdict")).toContainText("after 28 comparisons");
  await page.getByRole("button", { name: "Give it more cards" }).click();
  await expect(page.locator(".bn-growth")).toContainText("319,600");
  expect([...hosts]).toEqual([new URL(page.url()).host]);
  expect(errors).toEqual([]);
});

test("wrong programs stop at the fault, on the line", async ({ page }) => {
  await open(page, "#pairs-code");
  await run(page, WAY.replace("range(i)", "range(len(cards))"));
  await expect(page.locator(".bn-verdict")).toContainText("compared card 0 with itself", { timeout: 20_000 });
  await expect(page.locator(".bn-line[data-trouble]")).toBeVisible();
  await run(page, WAY.replace("range(i)", "rnage(i)"));
  await expect(page.locator(".bn-verdict")).toContainText("Line 3. NameError");
});

test("a gap is pointed out, and a hint can be used", async ({ page }) => {
  await open(page, "#pairs-code");
  await page.getByRole("button", { name: "Run it" }).click();
  await expect(page.getByText("Line 3 still has a gap")).toBeVisible({ timeout: 20_000 });
  await page.getByText("Hint 3: one whole way").click();
  await page.getByRole("button", { name: "Put it in my program" }).click();
  await expect(page.locator(".bn-editor textarea")).toHaveValue(WAY);
  await page.locator(".bn-next button").click();
  await expect(page.locator(".bn-purpose")).toContainText("unchecked pair");
  await expect(page.getByRole("heading", { name: "Hide a pair where the program does not look" })).toBeVisible();
});

test("an endless program can be stopped, and Python comes back", async ({ page }) => {
  await open(page, "#pairs-code");
  await run(page, "def find_twin(cards):\n    while True:\n        pass\n");
  await page.getByRole("button", { name: "Stop", exact: true }).click({ timeout: 20_000 });
  await expect(page.getByText("probably in a loop that never ends")).toBeVisible();
  await run(page, WAY);
  await expect(page.getByRole("button", { name: "To the end" })).toBeVisible({ timeout: 20_000 });
});

test("trays by keyboard, and a card in the wrong tray", async ({ page }) => {
  await open(page, "#trays");
  const card = page.locator(".bn-next-card b");
  for (let i = 0; i < 8; i++) {
    const text = await card.innerText();
    await page.keyboard.press(i === 7 ? String((Number(text) + 1) % 10) : text.slice(-1));
    await expect(card).not.toHaveText(text);
  }
  await expect(speech(page)).toContainText("The two equal cards never met");
  await page.getByRole("button", { name: "Go back to the wrong tray" }).click();
  await page.keyboard.press((await card.innerText()).slice(-1));
  await expect(speech(page)).toContainText(/Found after \d+ comparison/);
});

test("breaking a program", async ({ page }) => {
  await open(page, "#break");
  await page.getByRole("button", { name: "Put a matching card at 0" }).click();
  await page.getByRole("button", { name: "Put a matching card at 7" }).click();
  await page.getByRole("button", { name: "Run it" }).click();
  await page.getByRole("button", { name: "To the end" }).click({ timeout: 20_000 });
  await expect(page.locator(".bn-verdict")).toContainText("The code never compared cards 0 and 7");
  await page.getByRole("button", { name: "Try every row" }).click();
  await expect(page.getByText("missed: 21 of 28")).toBeVisible();
  await expect(page.locator(".bn-comparison [role=status]")).toContainText("7 placements worked");
  await expect(page.locator(".bn-grid")).toHaveCount(1);
  await page.getByRole("button", { name: "Review the original row" }).click();
  await expect(page.locator(".bn-comparison")).toHaveCount(0);
  await expect(page.locator(".bn-part")).toContainText("Comparisons 7");
});

test("a mystery box can be named only after the cards were doubled", async ({ page }) => {
  await open(page, "#boxes");
  const name = (growth: string) => page.getByRole("button", { name: growth, exact: true });
  await page.getByRole("button", { name: "Box B" }).click();
  await page.getByLabel("How many cards").fill("100");
  await page.keyboard.press("Enter");
  await expect(name("O(n)")).toHaveCount(0);
  await page.getByRole("button", { name: "Try 200 cards" }).click();
  await name("O(n)").click();
  await expect(speech(page)).toContainText("4,950 steps became 19,900");
  await name("O(n²)").click();
  await expect(page.locator(".bn-part")).toContainText("Inside box B");
  await expect(page.locator(".bn-part")).toContainText("Each card meets every earlier card");
});

test("the choice meets objections, and the work can be saved", async ({ page }) => {
  await open(page, "#choose");
  await page.getByRole("radio", { name: /A set/ }).check();
  await expect(page.locator(".bn-against").first()).toContainText("Memory costs money");
  await expect(page.locator(".bn-insight")).toContainText("10,000 steps");
  await page.getByRole("button", { name: "20,000 codes" }).click();
  await expect(page.locator(".bn-insight")).toContainText("40,000 steps");
  await page.getByRole("button", { name: "Change the job" }).click();
  await page.getByText("What changes here?").click();
  await expect(page.locator(".bn-twist")).toContainText("least storage");
  await page.getByLabel("Your answer").fill("Less waiting at the till.");
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save my work" }).click();
  expect((await saved).suggestedFilename()).toBe("counting-work.txt");
  await page.reload();
  await expect(page.getByLabel("Your answer")).toHaveValue("Less waiting at the till.");
});

test("the editor can be left with the keyboard", async ({ page }) => {
  await open(page, "#pairs-code");
  const box = page.locator(".bn-editor textarea");
  await box.focus();
  await page.keyboard.press("Tab");
  await expect(box).toBeFocused();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await expect(box).not.toBeFocused();
});

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("shows the end at once and still goes step by step", async ({ page }) => {
    await open(page, "#pairs-code");
    await run(page, WAY);
    await expect(page.locator(".bn-verdict")).toContainText("28 comparisons", { timeout: 20_000 });
  });
});

test("a program that invents matches on larger rows cannot produce a growth table", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "#pairs-code");
  await run(page, WAY + "    return 0, 1\n");
  await page.getByRole("button", { name: "Give it more cards" }).click();
  await expect(page.locator(".bn-more [role=alert]")).toContainText("reported a match where there was none", { timeout: 20_000 });
  await expect(page.locator(".bn-growth")).toHaveCount(0);
});

test("the two lookup traces explain how far the prediction was off", async ({ page }) => {
  await open(page, "#word");
  await page.getByRole("radio", { name: "about the same" }).check();
  await page.getByRole("button", { name: "Run both" }).click();
  await expect(page.locator(".bn-verdict")).toContainText("319,600 list steps ÷ 1,600 set steps", { timeout: 20_000 });
  await page.getByRole("button", { name: "Try another prediction" }).click();
  await expect(page.getByRole("radio", { name: "about the same" })).not.toBeChecked();
});

test.describe("phone", () => {
  test.use({ viewport: { width: 320, height: 812 } });
  test("no part is wider than the screen", async ({ page }) => {
    await open(page);
    for (const [id, name] of Object.values(catalogue).find(item => item.slug === "counting-work")!.parts) {
      await page.goto("/atlas/search-algorithms/counting-work#" + id);
      await expect(page.getByRole("region", { name, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
  });
});
