// sheet.ts — the one transform between the math window and the sheet's pixels. The scene
// reads control values through fromSheet; every figure draws through toSheet. One uniform
// scale, height-exact (C1): 710 px over the window's 2.9 math units, centres at the
// sheet's middle — the width remainder (~1.4 px a side) is absorbed invisibly.
import { type Pt } from "./model";

export const SHEET = { cx: 680, cy: 505, scale: 710 / 2.9 } as const; // ≈ 244.83 px per unit

/** Math to sheet: y up in the math, down on the canvas. */
export const toSheet = (p: Pt): [number, number] => [SHEET.cx + p.x * SHEET.scale, SHEET.cy - p.y * SHEET.scale];

/** Sheet to math — the inverse of toSheet, exact for every point the transform produced. */
export const fromSheet = (w: readonly number[]): Pt => ({ x: (w[0] - SHEET.cx) / SHEET.scale, y: (SHEET.cy - w[1]) / SHEET.scale });
