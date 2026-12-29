import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dependents, depth, pathTo, starChart, topoOrder } from "./graph";
import { getLesson, lessonSlugs, lessons, trackIds, tracks } from "./index";

const root = join(__dirname, "..", "..", "..");

describe("curriculum", () => {
  it("lists every slug exactly once, in both the union and the lesson files", () => {
    const slugs = lessons.map((l) => l.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect([...slugs].sort()).toEqual([...lessonSlugs].sort());
  });

  it("has one entry per track, with unique orders", () => {
    expect(tracks.map((t) => t.id).sort()).toEqual([...trackIds].sort());
    expect(new Set(tracks.map((t) => t.order)).size).toBe(tracks.length);
  });

  it("numbers lessons 1..n inside each track", () => {
    for (const id of trackIds) {
      const orders = lessons.filter((l) => l.track === id).map((l) => l.order).sort((a, b) => a - b);
      expect(orders).toEqual(orders.map((_, i) => i + 1));
    }
  });

  it("has no prerequisite cycles", () => {
    expect(topoOrder()).toHaveLength(lessons.length);
  });

  it("never lists a lesson as its own prerequisite", () => {
    for (const lesson of lessons) expect(lesson.prerequisites).not.toContain(lesson.slug);
  });

  it("orders routes so every prerequisite comes first", () => {
    for (const lesson of lessons) {
      const route = pathTo(lesson.slug);
      expect(route.at(-1)).toBe(lesson.slug);
      for (const slug of route) {
        for (const prerequisite of getLesson(slug).prerequisites) {
          expect(route.indexOf(prerequisite)).toBeLessThan(route.indexOf(slug));
        }
      }
    }
  });

  it("gives every lesson a depth one more than its deepest prerequisite", () => {
    for (const lesson of lessons) {
      const expected = lesson.prerequisites.length ? 1 + Math.max(...lesson.prerequisites.map(depth)) : 0;
      expect(depth(lesson.slug)).toBe(expected);
    }
    expect(dependents("vectors-and-dot-product").length).toBeGreaterThan(0);
  });

  it("places every lesson on the star chart, inside the unit disc", () => {
    const stars = starChart();
    expect(stars).toHaveLength(lessons.length);
    for (const star of stars) expect(Math.hypot(star.x, star.y)).toBeLessThanOrEqual(1.01);
    expect(starChart()).toEqual(stars);
  });

  it("fills in teaching content for every live lesson", () => {
    for (const lesson of lessons.filter((l) => l.status === "live")) {
      // A session has numbered parts where a picture has examples.
      expect((lesson.parts ?? lesson.steps)?.length, lesson.slug).toBeGreaterThanOrEqual(2);
      expect(lesson.maths?.length, lesson.slug).toBeGreaterThanOrEqual(1);
      expect(lesson.assumptions?.length, lesson.slug).toBeGreaterThanOrEqual(1);
      expect(lesson.references?.length, lesson.slug).toBeGreaterThanOrEqual(1);
    }
  });

  it("ships an explorer, a model and a model test for every lesson drawn as one picture", () => {
    for (const lesson of lessons.filter((l) => l.status === "live" && !l.parts)) {
      const dir = join(root, "src", "viz", lesson.track, lesson.slug);
      for (const file of ["Explorer.tsx", "model.ts", "model.test.ts"]) {
        expect(existsSync(join(dir, file)), `${lesson.slug}/${file}`).toBe(true);
      }
    }
  });

  it("registers every live lesson's scene", () => {
    const registry = readFileSync(join(root, "src", "viz", "registry.tsx"), "utf8");
    for (const lesson of lessons.filter((l) => l.status === "live")) {
      expect(registry, lesson.slug).toContain(`"${lesson.slug}"`);
    }
  });

  it("gives every track an accent colour in the site stylesheet", () => {
    const css = readFileSync(join(root, "src", "app", "(site)", "site.css"), "utf8");
    for (const id of trackIds) {
      expect(css).toContain(`--color-track-${id}:`);
      expect(css).toContain(`[data-track="${id}"]`);
    }
  });
});

