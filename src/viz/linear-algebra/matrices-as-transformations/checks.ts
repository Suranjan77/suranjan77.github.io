/**
 * The matrices plate's teaching checks, pure (first-plate.md §B). The Scene's draw
 * loop gathers the inputs and calls `checkMet`; nothing here touches the DOM.
 *
 * Baseline for every step (B1): arriving is not enough — the mark must come to
 * REST on the step's station (released, within 0.01). Each step adds its own action.
 */
export const FLAT = 0.05; // |det| below this counts as flat
export const MAXFREE = (50 * Math.PI) / 180; // the turn is clamped to ±50°
export const REST_EPS = 0.01;

export interface CheckInputs {
  /** The lesson step (= the station the reader should be on). */
  step: number;
  /** The pull's sprung value, 0..1. */
  value: number;
  /** True while the mark is held (or playing through). */
  dragging: boolean;
  /** Number of stations (six). */
  stations: number;
  /** Step 0: the farthest the mark has been dragged from station I since arriving. */
  farthest: number;
  /** The tally of turn actually applied since arriving, in radians. */
  turn: number;
  /** Which orders of the composition the reader has seen. */
  ordersSeen: readonly string[];
  /** det A at the pull's current state. */
  det: number;
}

export const restsOn = (station: number, value: number, dragging: boolean, stations: number) =>
  !dragging && Math.abs(value - station / Math.max(1, stations - 1)) < REST_EPS;

export function checkMet(i: CheckInputs): boolean {
  if (i.step < 0 || i.step >= i.stations) return false;
  if (!restsOn(i.step, i.value, i.dragging, i.stations)) return false;
  switch (i.step) {
    case 0: return i.farthest >= 0.05;
    case 1: return i.turn > 0.6;
    case 2: return Math.abs(Math.abs(i.det) - 2) <= 0.15;
    case 3: return Math.abs(i.det) < FLAT;
    case 4: return i.ordersSeen.includes("AB") && i.ordersSeen.includes("BA");
    case 5: return i.det < 0 && i.turn > Math.PI * 0.85;
    default: return false;
  }
}

/** Turn the solid by dTheta: clamp yaw to ±MAXFREE, tally only the change applied. */
export function applyTurn(yaw: number, turn: number, dTheta: number): { yaw: number; turn: number } {
  const next = Math.max(-MAXFREE, Math.min(MAXFREE, yaw + dTheta));
  return { yaw: next, turn: turn + Math.abs(next - yaw) };
}

/** `?yaw=` is untrusted: anything not finite is 0, the rest is clamped. */
export function parseYaw(raw: string | null): number {
  if (raw === null) return 0;
  const v = Number(raw);
  return Number.isFinite(v) ? Math.max(-MAXFREE, Math.min(MAXFREE, v)) : 0;
}
