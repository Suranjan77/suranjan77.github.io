/** What can be typed at each place. A word is stored as its number here, from 1. Zero means nothing. */
export const words = [
  ["The", "My", "One"], ["cat", "dog", "owl"], ["sat", "slept", "ran"], ["quietly", "outside", "here"], ["today", "again", "too"],
] as const;
export const most = words.length;

/**
 * The history of a text editor. `line` is the list that Undo and Redo walk along, `at` is how many of its words are
 * on the page, and `dropped` holds what nothing leads to any more, by place.
 */
export type History = { line: number[]; at: number; dropped: number[] };
export const word = (place: number, choice: number) => words[place][choice - 1];
export const text = (h: History) => h.line.slice(0, h.at).map((choice, place) => word(place, choice)).join(" ");

export const undo = (h: History): History => ({ ...h, at: Math.max(0, h.at - 1) });
export const redo = (h: History): History => ({ ...h, at: Math.min(h.line.length, h.at + 1) });
/** A new word is linked in after the present one. Whatever was next until now loses its only way in. */
export function type(h: History, choice: number): History {
  if (h.at === most) return h;
  const lost = h.line.map((old, place) => (place < h.at ? 0 : old));
  return { line: [...h.line.slice(0, h.at), choice], at: h.at + 1, dropped: h.line.length > h.at ? lost : [] };
}
/** The words on offer. The one that Redo would bring back is left out. */
export const offers = (h: History) => (h.at === most ? [] : [1, 2, 3].filter((choice) => choice !== h.line[h.at]));
