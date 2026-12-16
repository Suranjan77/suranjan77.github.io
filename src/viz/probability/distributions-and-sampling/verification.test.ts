/**
 * Independent check of every number the heights sampling page shows or states.
 * This file re-derives each value with its own erf (power series), its own inversion and its own
 * 1,000-person line, never through model.ts, then checks model.ts, the readings and the lesson copy
 * against it. Derivations: docs/verification/distributions-and-sampling.md.
 */
import { describe, expect, it } from "vitest";
import { probabilityLessons } from "@/content/curriculum/lessons/probability";
import { createRng } from "@/viz/kit/math/rng";
import { GROUP_IDS, drawPlaces, groups, personAt, personHeight, quarterCuts, type GroupId } from "./model";

// ---- Independent maths -------------------------------------------------------------------------
function erf(x: number): number {
  // Maclaurin series; converges to machine precision for |x| < 6. Beyond that 1 − |erf| < 2e-17.
  if (Math.abs(x) >= 6) return Math.sign(x);
  let sum = 0;
  let term = x;
  for (let n = 0; n < 400; n++) {
    sum += term / (2 * n + 1);
    term *= (-x * x) / (n + 1);
    if (Math.abs(term) < 1e-17) break;
  }
  return (2 / Math.sqrt(Math.PI)) * sum;
}
const Phi = (x: number, m: number, s: number) => 0.5 * (1 + erf((x - m) / (s * Math.SQRT2)));
const phi = (x: number, m: number, s: number) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
const MIX: Record<GroupId, [number, number, number][]> = {
  women: [[1, 161.2, 7.1]],
  men: [[1, 175.1, 7.6]],
  everyone: [[0.5, 161.2, 7.1], [0.5, 175.1, 7.6]],
};
const F = (id: GroupId) => (x: number) => MIX[id].reduce((a, [w, m, s]) => a + w * Phi(x, m, s), 0);
const p = (id: GroupId) => (x: number) => MIX[id].reduce((a, [w, m, s]) => a + w * phi(x, m, s), 0);
function Q(id: GroupId, u: number): number {
  let lo = 50;
  let hi = 300;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (F(id)(mid) < u) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
const line = (id: GroupId) => Array.from({ length: 1000 }, (_, i) => Q(id, (i + 0.5) / 1000));

// ---- 1. Data source ----------------------------------------------------------------------------
describe("CDC Table 7 fit", () => {
  const P = [0.05, 0.1, 0.15, 0.25, 0.5, 0.75, 0.85, 0.9, 0.95];
  const table = {
    women: { mean: 161.2, q: [149.6, 152.0, 153.9, 156.4, 161.2, 166.1, 168.6, 170.4, 172.5] },
    men: { mean: 175.1, q: [162.2, 165.2, 167.5, 170.0, 175.2, 180.1, 183.0, 184.8, 187.2] },
  };
  const z = P.map((u) => { let lo = -8; let hi = 8; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (Phi(m, 0, 1) < u) lo = m; else hi = m; } return (lo + hi) / 2; });

  it("least-squares SDs are 7.0636 (women) and 7.5818 (men), rounded to 7.1 and 7.6", () => {
    const fit = ({ mean, q }: { mean: number; q: number[] }) =>
      z.reduce((s, zi, i) => s + zi * (q[i] - mean), 0) / z.reduce((s, zi) => s + zi * zi, 0);
    expect(fit(table.women)).toBeCloseTo(7.0636, 4);
    expect(fit(table.men)).toBeCloseTo(7.5818, 4);
  });

  it("largest gap between model and table is 0.401 cm (men, 95th percentile)", () => {
    const gaps = (["women", "men"] as const).flatMap((id) => P.map((u, i) => Math.abs(Q(id, u) - table[id].q[i])));
    expect(Math.max(...gaps)).toBeCloseTo(0.4009, 3);
    expect(Math.abs(Q("men", 0.95) - 187.2)).toBeCloseTo(0.4009, 3);
  });
});

// ---- 2. Model agrees with the independent maths -------------------------------------------------
describe("model.ts against the independent derivation", () => {
  it("every person in every line agrees to 0.001 cm", () => {
    for (const id of GROUP_IDS) {
      const mine = line(id);
      mine.forEach((h, i) => expect(Math.abs(personHeight(groups[id], i) - h)).toBeLessThan(1e-3));
    }
  });

  it("quartiles agree to 0.001 cm", () => {
    for (const id of GROUP_IDS) quarterCuts(groups[id]).forEach((c, k) => expect(Math.abs(c - Q(id, (k + 1) / 4))).toBeLessThan(1e-3));
  });

  it("the seeded places are the kit generator's first draws, seed 17", () => {
    const rng = createRng(17);
    expect(drawPlaces(50)).toEqual(Array.from({ length: 50 }, () => rng.next()));
  });
});

// ---- 3. Numbers the page and lesson state -------------------------------------------------------
describe("stated numbers", () => {
  const lesson = probabilityLessons.find((l) => l.slug === "distributions-and-sampling")!;
  const widths = (id: GroupId) => {
    const e = [Q(id, 0.0005), Q(id, 0.25), Q(id, 0.5), Q(id, 0.75), Q(id, 0.9995)];
    return e.slice(1).map((v, k) => v - e[k]);
  };

  it("default reading: place 61.0% is person 611 at 171.1 cm (everyone)", () => {
    expect(personAt(0.61)).toBe(610);
    expect(Q("everyone", 610.5 / 1000).toFixed(1)).toBe("171.1");
  });

  it("step 4: quarter widths for everyone are 21.4, 7.2, 7.6 and 23.1 cm", () => {
    expect(widths("everyone").map((w) => w.toFixed(1))).toEqual(["21.4", "7.2", "7.6", "23.1"]);
    expect(lesson.steps![3].observe).toContain("7.2 and 7.6 cm");
    expect(lesson.steps![3].observe).toContain("21.4 and 23.1 cm");
  });

  it("step 5: women's outline is narrower and taller than everyone's", () => {
    expect(widths("women")[1] + widths("women")[2]).toBeLessThan(widths("everyone")[1] + widths("everyone")[2]);
    expect(p("women")(161.2)).toBeGreaterThan(p("everyone")(165.33));
  });

  it("step 6: place 50% is person 501 at 167.9 cm", () => {
    expect(personAt(0.5)).toBe(500);
    expect(Q("everyone", 500.5 / 1000).toFixed(1)).toBe("167.9");
    expect(lesson.steps![5].observe).toContain("167.9 cm");
  });

  it("everyone has exactly one hump, at 165.33 cm", () => {
    const d = p("everyone");
    const modes: number[] = [];
    for (let x = 120; x <= 220; x += 0.005) if (d(x) > d(x - 0.005) && d(x) > d(x + 0.005)) modes.push(x);
    expect(modes).toHaveLength(1);
    expect(modes[0]).toBeCloseTo(165.33, 1);
  });
});

// ---- 4. The seeded pile against the line it samples ---------------------------------------------
describe("seeded pile", () => {
  /** χ² critical value at α = 0.01 (Wilson–Hilferty). */
  const critical = (df: number) => df * (1 - 2 / (9 * df) + 2.3263 * Math.sqrt(2 / (9 * df))) ** 3;

  it("2,000 picks fit each group's 1,000-person line (χ², bins pooled upward from the short end to expected ≥ 5)", () => {
    const report: string[] = [];
    for (const id of GROUP_IDS) {
      const people = line(id);
      const bin = (h: number) => Math.floor((h - 130) / 2);
      const expected = new Array<number>(40).fill(0);
      people.forEach((h) => { expected[bin(h)] += 2000 / 1000; });
      const observed = new Array<number>(40).fill(0);
      drawPlaces(2000).forEach((u) => { observed[bin(people[Math.min(999, Math.floor(u * 1000))])] += 1; });
      // Pool bins upward from the short end until each cell expects at least 5; the tall-end remainder joins the last cell.
      const cells: [number, number][] = [];
      let e = 0;
      let o = 0;
      for (let k = 0; k < 40; k++) { e += expected[k]; o += observed[k]; if (e >= 5) { cells.push([o, e]); e = 0; o = 0; } }
      if (e > 0) { const last = cells[cells.length - 1]; last[0] += o; last[1] += e; }
      const chi2 = cells.reduce((s, [ob, ex]) => s + (ob - ex) ** 2 / ex, 0);
      const df = cells.length - 1;
      report.push(`${id}: chi2 ${chi2.toFixed(2)}, df ${df}, critical ${critical(df).toFixed(2)}`);
      expect(chi2).toBeLessThan(critical(df));
    }
    console.log(report.join("\n"));
  });

  it("noise of the tallest bar (everyone): standard error at 10, 500 and 2,000 picks", () => {
    const people = line("everyone");
    const counts = new Array<number>(40).fill(0);
    people.forEach((h) => { counts[Math.floor((h - 130) / 2)] += 1; });
    const pk = Math.max(...counts) / 1000;
    const se = (n: number) => Math.sqrt((pk * (1 - pk)) / n) / 2;
    console.log(`tallest bin p=${pk}, height ${(pk / 2).toFixed(4)}; SE n=10 ${se(10).toFixed(4)}, n=500 ${se(500).toFixed(4)}, n=2000 ${se(2000).toFixed(4)}`);
    expect(se(10) / (pk / 2)).toBeGreaterThan(0.5);
    expect(se(2000) / (pk / 2)).toBeLessThan(0.1);
  });
});
