// draw-lever.ts — the data lever at bottom left: a plate frame trimmed inside the border, a rail
// between two stations, small circles at each station, and a ring-and-dot pick around the chosen
// one. Line work like P87's balance and P88's map: six entries whatever the choice, no wash, no
// hatch. The day-flip itself is P83's watchLever and P84's keyed bucket — this file only draws
// where the reader's pick stands.

import { B } from "@/viz/plate/engine/index.js";

/** Frozen picture pins (printer: print-mle11.mjs). `frame` is the design's (240, 980)–(620, 1040)
 *  with the bottom trimmed to 1026 — one pixel inside the border hairline, P88's convention; the
 *  design's 1040 crossed BOTH border lines. `heaps`/`sack` are P83's createChoice wiring pins. */
export const LEVER = {
  frame: [240, 980, 620, 1026] as readonly [number, number, number, number],
  heaps: [330, 1010] as readonly [number, number],
  sack: [530, 1010] as readonly [number, number],
  stationR: 4,     // the small circles at each station
  ringR: 9,        // the pick ring around the chosen station
  dotR: 3,         // the dot inside the ring
  labelY: 994,     // engraved label baseline — the scene engraves (size below)
  labelSize: 10,
};

/** The option labels — mirrors P83's createChoice `label:` strings exactly; the wiring keeps its
 *  options internal, so the picture pins them and the suite pins the literals (P90 deviation). */
export const LEVER_LABELS: Record<string, string> = {
  heaps: "the day's heaps",
  sack: "the heaps and the stray sack",
};

/** The station for a chosen id — throws on an unknown id; the wiring only ever passes the two. */
export function stationFor(id: string): readonly [number, number] {
  if (id === "heaps") return LEVER.heaps;
  if (id === "sack") return LEVER.sack;
  throw new TypeError(`draw-lever: unknown lever "${id}"`);
}

/** The plate at rest — both stations drawn always, the pick standing on the chosen one. Six ink
 *  entries whatever `chosen`: frame, rail, two stations, ring, dot. Deterministic: the engine's
 *  grain is seeded, so rebuilds agree by construction (printer-verified). */
export function drawLever(ink: B.Ink, chosen: string): void {
  const [x0, y0, x1, y1] = LEVER.frame;
  B.outline(ink, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { w: 1.2 }); // the plate (1 entry)
  B.stroke(ink, [LEVER.heaps, LEVER.sack], 0.8);                        // the rail (1 entry)
  for (const s of [LEVER.heaps, LEVER.sack]) {                          // the stations (2 entries)
    B.outline(ink, B.ellipsePts(s[0], s[1], LEVER.stationR, LEVER.stationR), { w: 0.9 });
  }
  const [px, py] = stationFor(chosen);
  B.outline(ink, B.ellipsePts(px, py, LEVER.ringR, LEVER.ringR), { w: 1.4 }); // the pick ring (1)
  ink.dot(px, py, LEVER.dotR);                                                 // ... and its dot (1)
}
