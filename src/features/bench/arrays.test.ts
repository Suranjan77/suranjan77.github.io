import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, expect, it } from "vitest";
import { growStart, growWay, indexWay, series, type ArrayReply } from "./arrays";

let python: (request: string) => string;
beforeAll(async () => {
  const at = resolve("public/bench/python/314.0.8");
  const { loadPyodide } = await import(/* @vite-ignore */ pathToFileURL(resolve(at, "pyodide.mjs")).href);
  const runtime = await loadPyodide({ indexURL: at });
  runtime.runPython(readFileSync("public/bench/arrays.py", "utf8"));
  python = runtime.globals.get("run");
}, 60_000);
const run = (job: "lookup" | "grow", code: string): ArrayReply => JSON.parse(python(JSON.stringify({ job, code, series })));

it("checks the minute against the slot, including the first and last minutes", () => {
  expect(run("lookup", indexWay.replace("- 1", "- 0")).rows[0]).toMatchObject({ result: "35", issue: expect.stringContaining("Index 0 holds 43") });
  const good = run("lookup", indexWay);
  expect(good.rows.map(r => r.result)).toEqual(["43", "35", "51", "47"]);
  expect(good.rows.every(r => !r.issue)).toBe(true);
  expect(run("lookup", "def steps_in(steps, minute): return steps[minute - 1]")).toEqual(good);
  expect(run("lookup", "def steps_in(steps, minute): return 43").rows.at(-1)?.step).toBe("Minute 2");
});

it("stops at the first lost letter, even if a copy is placed after return", () => {
  for (const code of [growStart, growStart + "\n    new[:size] = old"]) {
    expect(run("grow", code).rows.at(-1)).toMatchObject({ step: "Add c", result: "· · c ·", issue: expect.stringContaining("slot 0") });
  }
  expect(run("grow", growWay).rows.at(-1)).toMatchObject({ step: "Add e", result: "a b c d e · · ·", issue: "" });
  expect(run("grow", "def grow(old): return old + [None] * len(old)")).toEqual(run("grow", growWay));
});

it("reports line numbers, bad returns and exits without poisoning the next run", () => {
  expect(run("lookup", "def steps_in(steps, minute):\n    return minute / 0").error?.line).toBe(2);
  expect(run("grow", "def grow(old): return old").error?.text).toContain("4 places");
  expect(run("lookup", "raise SystemExit").error?.text).toContain("SystemExit");
  expect(run("lookup", "").error?.text).toContain("steps_in");
  expect(run("lookup", indexWay).error).toBeUndefined();
});
