import { binaryCases, binaryReadout } from "./model";

const coefficientStep = 1e-9;
export const spec = {
  data: [0, 0, 3, 1], mode: [1, 0, 1, 1], slope: [1, -4, 4, coefficientStep],
  intercept: [0, -5, 5, coefficientStep], row: [3, 0, 6, 1], gate: [.6, .01, .99, .01],
  pinned: [0, 0, 1, 1], pinnedSlope: [1, -4, 4, coefficientStep],
  pinnedIntercept: [0, -5, 5, coefficientStep], fit: [0, 0, 3, 1], iterations: [0, 0, 300, 1],
} as const;
export const presets = [
  { mode: 0, gate: .5 }, { pinned: 1, gate: .5 }, { intercept: -4, pinned: 1, gate: .5 },
  { data: 1, row: 6, intercept: -2, gate: .5 }, { data: 2, row: 4, gate: .99 },
];

export type State = Record<keyof typeof spec, number>;

export function mail(state: State) {
  const pinned = state.pinned ? { slope: state.pinnedSlope, intercept: state.pinnedIntercept } : null;
  const rows = binaryCases[state.data];
  const chosen = Math.min(state.row, rows.length - 1);
  const results = rows.map(row => binaryReadout(state, row, state.gate));
  const chance = state.mode === 1;
  const now = results[chosen], before = pinned && binaryReadout(pinned, rows[chosen], state.gate);
  const slipped = rows.filter(([, y], i) => y === 1 && !results[i].decision).length;
  const blocked = rows.filter(([, y], i) => y === 0 && results[i].decision).length;
  const odd = results.filter(result => result.z < 0 || result.z > 1).length;
  const total = results.reduce((sum, result) => sum + (chance ? result.log : result.squared), 0);

  return { pinned, rows, chosen, results, chance, now, before, slipped, blocked, odd, total };
}

export function picture(s: State, narrow: boolean, sent: boolean, won: boolean, blind = false) {
  const { rows, chosen } = mail(s);
  return [+narrow, s.mode, s.slope, s.intercept, s.gate, s.pinnedSlope, s.pinnedIntercept, s.pinned, blind && !sent ? -1 : +sent, +won, s.fit, chosen, ...rows.flat()];
}

export function opening(i: number, replay: number): State {
  const alt = replay % 2;
  const base = { mode: 1, slope: 1, intercept: 0, fit: 0, iterations: 0, pinned: 0, pinnedSlope: 1, pinnedIntercept: 0 };
  if (!i) return { ...base, data: 3, gate: alt ? .15 : .9, row: alt ? 1 : 2, intercept: alt ? .5 : -.5 };
  if (i === 1) return { ...base, data: 2, gate: .5, row: 4, intercept: alt ? -.5 : 0, pinnedIntercept: alt ? -.5 : 0, pinned: 1 };
  return { ...base, data: 0, gate: .9, row: 3, intercept: alt ? 1 : 0 };
}

export function success(i: number, state: State, sent: boolean) {
  const { results, blocked, slipped } = mail(state);
  if (i === 0) return !slipped && !blocked;
  if (i === 1) return !results[4]?.decision && results[4]?.log < 1;
  return sent && slipped === 0 && blocked === 1;
}
