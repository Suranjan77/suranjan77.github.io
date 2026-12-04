/**
 * The concept graph, derived from each lesson's prerequisites. Nothing here is
 * placed by hand: add a lesson and its position, depth and routes follow.
 */
import { getLesson, lessons, orderedTracks } from "./index";
import type { LessonSlug, TrackId } from "./slugs";
import type { Lesson } from "./types";

export interface Edge {
  from: LessonSlug;
  to: LessonSlug;
}

/** Every prerequisite edge, pointing from prerequisite to lesson. */
export function edges(): Edge[] {
  return lessons.flatMap((lesson) => lesson.prerequisites.map((from) => ({ from, to: lesson.slug })));
}

/** Kahn's algorithm. Throws if the prerequisites contain a cycle. */
export function topoOrder(): LessonSlug[] {
  const indegree = new Map<LessonSlug, number>(lessons.map((l) => [l.slug, l.prerequisites.length]));
  const out = new Map<LessonSlug, LessonSlug[]>();
  for (const { from, to } of edges()) out.set(from, [...(out.get(from) ?? []), to]);

  // Stable order: by track order, then lesson order.
  const rank = (slug: LessonSlug) => {
    const lesson = getLesson(slug);
    const track = orderedTracks.findIndex((t) => t.id === lesson.track);
    return track * 100 + lesson.order;
  };
  const queue = lessons.filter((l) => l.prerequisites.length === 0).map((l) => l.slug).sort((a, b) => rank(a) - rank(b));
  const order: LessonSlug[] = [];
  while (queue.length) {
    const slug = queue.shift()!;
    order.push(slug);
    for (const next of out.get(slug) ?? []) {
      const remaining = indegree.get(next)! - 1;
      indegree.set(next, remaining);
      if (remaining === 0) {
        queue.push(next);
        queue.sort((a, b) => rank(a) - rank(b));
      }
    }
  }
  if (order.length !== lessons.length) {
    const stuck = lessons.filter((l) => !order.includes(l.slug)).map((l) => l.slug);
    throw new Error(`Prerequisite cycle among: ${stuck.join(", ")}`);
  }
  return order;
}

/** All lessons a lesson depends on, directly or indirectly. */
export function prerequisiteClosure(slug: LessonSlug): Set<LessonSlug> {
  const seen = new Set<LessonSlug>();
  const stack = [...getLesson(slug).prerequisites];
  while (stack.length) {
    const next = stack.pop()!;
    if (seen.has(next)) continue;
    seen.add(next);
    stack.push(...getLesson(next).prerequisites);
  }
  return seen;
}

/** Lessons that list this one as a direct prerequisite. */
export function dependents(slug: LessonSlug): Lesson[] {
  return lessons.filter((lesson) => lesson.prerequisites.includes(slug));
}

const depthCache = new Map<LessonSlug, number>();

/** Length of the longest prerequisite chain leading to a lesson (0 for none). */
export function depth(slug: LessonSlug): number {
  const cached = depthCache.get(slug);
  if (cached !== undefined) return cached;
  const prerequisites = getLesson(slug).prerequisites;
  const value = prerequisites.length === 0 ? 0 : 1 + Math.max(...prerequisites.map(depth));
  depthCache.set(slug, value);
  return value;
}

export function maxDepth(): number {
  return Math.max(...lessons.map((lesson) => depth(lesson.slug)));
}

/** A route: every lesson needed for the target, in a valid order, ending with it. */
export function pathTo(slug: LessonSlug): LessonSlug[] {
  const needed = prerequisiteClosure(slug);
  needed.add(slug);
  return topoOrder().filter((s) => needed.has(s));
}

/** Links between tracks: how many prerequisite edges cross from one track to another. */
export function trackLinks(): { from: TrackId; to: TrackId; count: number }[] {
  const counts = new Map<string, number>();
  for (const { from, to } of edges()) {
    const a = getLesson(from).track;
    const b = getLesson(to).track;
    if (a === b) continue;
    const key = `${a}>${b}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].map(([key, count]) => {
    const [from, to] = key.split(">") as [TrackId, TrackId];
    return { from, to, count };
  });
}

/** Tracks a track draws on, and tracks that draw on it. */
export function trackNeighbours(track: TrackId) {
  const links = trackLinks();
  return {
    needs: links.filter((l) => l.to === track).sort((a, b) => b.count - a.count).map((l) => l.from),
    unlocks: links.filter((l) => l.from === track).sort((a, b) => b.count - a.count).map((l) => l.to),
  };
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface StarPosition {
  slug: LessonSlug;
  track: TrackId;
  /** In [-1, 1], centre of the chart at (0, 0). */
  x: number;
  y: number;
  depth: number;
}

/**
 * Deterministic star-chart layout. Each track owns an angular sector; a
 * lesson's distance from the centre grows with its prerequisite depth, so
 * foundations sit near the middle and advanced ideas on the rim.
 */
export function starChart(seed = 7): StarPosition[] {
  const random = mulberry32(seed);
  const deepest = Math.max(1, maxDepth());
  const sector = (Math.PI * 2) / orderedTracks.length;
  const positions: StarPosition[] = [];
  orderedTracks.forEach((track, trackIndex) => {
    const centreAngle = -Math.PI / 2 + trackIndex * sector;
    const inTrack = lessons.filter((l) => l.track === track.id).sort((a, b) => a.order - b.order);
    inTrack.forEach((lesson, i) => {
      const d = depth(lesson.slug);
      const spread = inTrack.length > 1 ? i / (inTrack.length - 1) - 0.5 : 0;
      const angle = centreAngle + spread * sector * 0.62 + (random() - 0.5) * sector * 0.12;
      const radius = 0.2 + 0.74 * (d / deepest) + (random() - 0.5) * 0.05;
      positions.push({
        slug: lesson.slug,
        track: track.id,
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        depth: d,
      });
    });
  });
  return positions;
}

/** Centre angle (radians) of a track's sector on the star chart. */
export function trackAngle(track: TrackId): number {
  const index = orderedTracks.findIndex((t) => t.id === track);
  return -Math.PI / 2 + index * ((Math.PI * 2) / orderedTracks.length);
}
