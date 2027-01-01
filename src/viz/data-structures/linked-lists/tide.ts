import { offers, text, type History } from "./model";

// River solver, surface texture, and the phase tables in river.blood.
export const cells = 46940;

export function voyage(replay: number, round: number) {
  const line = Array.from({ length: round ? 5 : 3 }, (_, i) => 1 + (replay + i * (replay % 2)) % 3);
  const start: History = { line, at: round === 1 ? 0 : line.length, dropped: [] };
  const keep = round === 0 ? 2 : round === 1 ? 5 : 1 + (replay + 1) % 3;
  const count = line.length - keep;
  const target = text({ ...start, at: keep });
  const won = (h: History) => round === 2
    ? h.dropped.filter(Boolean).length === count && h.at === keep + 1 && text(h).startsWith(target + " ")
    : text(h) === target && h.line.join() === line.join() && !h.dropped.some(Boolean);
  return { start, won, count, target };
}

export const input = (phone: boolean, h: History, lit: boolean) => [
  +phone, h.at, +lit, ...[h.line, h.dropped].flatMap(row => Array.from({ length: 5 }, (_, i) => row[i] ?? 0)),
  ...[1, 2, 3].map(c => offers(h).includes(c) ? c : 0),
];
