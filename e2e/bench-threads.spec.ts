import { expect, test, type Page } from "@playwright/test";

const speech = (page: Page) => page.locator(".bn-says");
const desk = (page: Page, t: number) => page.locator(".bn-desk, .bn-door").nth(t).getByRole("button");
async function open(page: Page, hash = "") {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`/atlas/parallel-computing/shared-memory${hash}`);
  return errors;
}
async function run(page: Page, code: string) {
  await page.locator(".bn-editor textarea").fill(code);
  await page.getByRole("button", { name: "Run it" }).click();
  await page.getByRole("button", { name: "To the end" }).click({ timeout: 20_000 });
}
const count = (line: string) => `def work(me, count):\n    for person in range(2):\n        ${line}\n`;

test("by hand: a count is lost, down to two", async ({ page }) => {
  const errors = await open(page, "#race");
  await page.getByRole("button", { name: "3 people per door" }).click();
  await desk(page, 0).click();
  await desk(page, 1).click();
  await expect(speech(page)).toContainText("Both doors have read 0");
  await expect(speech(page)).toContainText("going to write 1");
  for (const t of [1, 1, 1, 0, 1, 0, 0, 0, 0, 1]) await desk(page, t).click();
  await expect(speech(page)).toContainText("4 people are missing");
  await expect(speech(page)).toContainText("Two is the lowest it can go");
  await page.getByText("Every order for one person per door").click();
  await expect(page.locator(".bn-six li")).toHaveCount(6);
  expect(errors).toEqual([]);
});

test("the plain counter is wrong in most orders, atomic_add in none", async ({ page }) => {
  const hosts = new Set<string>();
  page.on("request", (r) => { if (r.url().startsWith("http")) hosts.add(new URL(r.url()).host); });
  const errors = await open(page, "#count-code");
  await run(page, count("count[0] += 1"));
  await expect(page.locator(".bn-verdict")).toContainText("wrong in 64 of them, and right in 6");
  await expect(page.locator(".bn-verdict")).toContainText("look for two reads before either worker writes");
  await run(page, count("atomic_add(count, 0, 1)"));
  await expect(page.locator(".bn-verdict")).toContainText("Right in every order");
  expect([...hosts]).toEqual([new URL(page.url()).host]);
  expect(errors).toEqual([]);
});

test("a write can be guessed before it happens", async ({ page }) => {
  await open(page, "#count-code");
  await run(page, count("count[0] += 1"));
  await page.getByRole("button", { name: "Again", exact: true }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const guess = page.getByRole("button", { name: "Let me guess" });
  for (let i = 0; i < 8 && !(await guess.isVisible()); i++) await page.getByRole("button", { name: "One step" }).click();
  await guess.click();
  await expect(speech(page)).toContainText("What will count[0] say");
  await page.getByRole("button", { name: /^It will say/ }).first().click();
  await expect(speech(page)).toContainText(/Yes\.|Here’s what happened/);
});

test("the last seat: B is beaten, C is not", async ({ page }) => {
  await open(page, "#seat");
  await page.getByRole("button", { name: "Program B" }).click();
  for (const t of [0, 1, 0, 1, 0, 1]) {
    await expect(desk(page, t)).toBeEnabled({ timeout: 20_000 });
    const before = await desk(page, t).innerText();
    await desk(page, t).click();
    await expect(desk(page, t)).not.toHaveText(before, { ignoreCase: true });
  }
  await expect(page.locator(".bn-verdict")).toContainText("Sold twice");
  await page.getByRole("button", { name: "Program C" }).click();
  await desk(page, 0).click();
  await expect(desk(page, 0)).toContainText(/sold/i);
  await desk(page, 0).click();
  await expect(desk(page, 0)).toContainText(/finished/i);
  await desk(page, 1).click();
  await page.getByRole("button", { name: "Try every order" }).click();
  await expect(page.getByText("The first gets 1 and sells, the next gets 0 and does not sell.", { exact: false })).toBeVisible();
});

test("adding in pairs: sums on one row share a round", async ({ page }) => {
  await open(page, "#sum");
  const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await press("5"); await press("Add 5 and 2");
  await expect(speech(page)).toContainText("5 + 2 = 7, in round 1");
  await expect(speech(page)).toContainText("Another pair can be added in the same round");
  await press("8"); await press("Add 8 and 3");
  await press("7, from round 1"); await press("Add 7 and 11");
  await expect(speech(page)).toContainText("18, after 2 rounds");
  await press("Now try 8 numbers");
  await press("Add them all for me");
  await expect(speech(page)).toContainText("after 3 rounds");
  await expect(page.locator(".bn-grows")).toContainText("7 alone");
  await press("Start again");
  await press("5"); await press("Add 5 and 2");
  await press("Undo");
  await expect(speech(page)).toContainText("Press 5 and then 2 to start");
});

test("the tree needs both barriers", async ({ page }) => {
  await open(page, "#sum-code");
  const start = await page.locator(".bn-editor textarea").inputValue();
  await run(page, start);
  await expect(page.locator(".bn-verdict")).toContainText("before any thread wrote to that slot");
  const one = start.replace("numbers[me]\n", "numbers[me]\n    barrier()\n");
  await run(page, one);
  await expect(page.locator(".bn-verdict")).toContainText("The sum should be 18");
  await run(page, one.replace("        step = step", "        barrier()\n        step = step"));
  await expect(page.locator(".bn-verdict")).toContainText("There are 480 orders");
});

test("counting at home first needs 12 visits", async ({ page }) => {
  await open(page, "#votes");
  await run(page, "def work(me, count, votes):\n    mine = [0, 0, 0]\n    for vote in votes:\n        mine[vote] += 1\n    for vote in range(3):\n        atomic_add(count, vote, mine[vote])\n");
  await expect(page.locator(".bn-verdict")).toContainText("12 visits for 20 votes");
  await expect(page.locator(".bn-verdict")).toContainText("Right in all tested orders");
  await expect(page.locator(".bn-verdict")).toContainText("The unchecked orders could still give a different result");
  await page.getByRole("button", { name: "Give them more votes" }).click();
  await expect(page.locator(".bn-growth")).toContainText("4,000");
  await expect(page.locator(".bn-more")).toContainText("your visit count stays the same as votes increase");
});

test("sorting the lines: the order really runs", async ({ page }) => {
  await open(page, "#order");
  const go = async () => {
    await page.getByRole("button", { name: "Run it" }).click();
    await page.getByRole("button", { name: "To the end" }).click({ timeout: 20_000 });
  };
  await go();
  await expect(page.locator(".bn-verdict")).toContainText("before any thread wrote to that slot");
  const up = async (line: RegExp, times: number) => { for (let i = 0; i < times; i++) await page.getByRole("button", { name: line }).click(); };
  await up(/Move up: if me < 3:\s+mine/, 4);
  await expect(page.getByText("Clear the old vote counts is now step 1 of 5.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Move down: if me < 3:\s+mine/ })).toBeFocused();
  await up(/Move up: barrier\(\)\s+# wait$/, 2);
  await up(/Move up: barrier\(\)\s+# wait again/, 1);
  await go();
  await expect(page.locator(".bn-verdict")).toContainText(/Right in (every order|all tested orders)/);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("no part is wider than the screen", async ({ page }) => {
    await open(page);
    for (const id of ["race", "count-code", "seat", "sum", "sum-code", "votes", "order", "choose"]) {
      await page.goto(`/atlas/parallel-computing/shared-memory#${id}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBeLessThanOrEqual(375);
    }
  });
});
