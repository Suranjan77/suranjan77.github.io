import { deal, key, pairsOf, pairsState, remaining, traysState, type Deck, type Pair, type Put } from "./model";

export function pockets(n: number, compared: readonly Pair[], puts: readonly Put[] = []) {
  const counts = new Map<string, number>();
  for (const pair of compared) {
    const id = key(...pair);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const tray = new Map(puts.map(p => [p.card, p.tray]));
  const cells = [];
  for (let b = 1; b < n; b++) for (let a = 0; a < b; a++) {
    const apart = tray.has(a) && tray.has(b) && tray.get(a) !== tray.get(b);
    cells.push({ a, b, hits: counts.get(key(a, b)) ?? 0, apart });
  }
  return cells;
}

export function sheet(n: number) {
  const dx = 318 / (n - 1), dy = (n > 8 ? 224 : 168) / (n - 1);
  const x = (a: number) => 32 + (a + .5) * dx, y = (b: number) => 7 + (b - .5) * dy;
  return { dx, dy, x, y, height: y(n - 1) + dy / 2 + 27 };
}

export function shifts(replay: number) {
  const pairs = remaining(4, []);
  pairs.splice((5 + replay) % pairs.length, 1);
  const deck = deal(8, [(2 + replay) % 5, 7], 48 + replay % 5);
  const n = 8 + 2 * (replay % 5);
  return { pairs, deck, n, rows: n / 2, rings: (height: number) => height * (n / 2) === pairsOf(n) };
}

export const filed = (deck: Deck, puts: Put[]) => {
  const state = traysState(deck.numbers,puts);
  const wrong = puts.findIndex(p => deck.numbers[p.card] % 10 !== p.tray);
  return { ...state, wrong, won: !!state.found && wrong < 0 && state.comparisons < pairsOf(deck.numbers.length) };
};

export function packInput(phone: boolean, deck: Deck, tries: Pair[], held: number | null,
  puts: Put[] | null, reference: number, bell: number, lit: boolean) {
  const n = deck.numbers.length;
  const hand = pairsState(n,tries);
  const sort = puts && traysState(deck.numbers, puts);
  const focus = sort?.found ?? hand.twins;
  const cards = deck.numbers.flatMap((value,i) => {
    if (sort && puts) {
      const tray = puts[i]?.tray ?? -1;
      return [value,tray,sort.trays[tray]?.indexOf(i) ?? 0];
    }
    const checked = (other: number) => hand.tried.has(key(i,other));
    const complete = deck.numbers.every((_,j) => i === j || checked(j));
    return [value,-1,focus?.includes(i) ? 3 : complete ? 2 : held !== null && checked(held) ? 1 : 0];
  });
  return [+phone,+!!sort,n,sort?.comparisons ?? tries.length,reference,focus?.[0] ?? held ?? -1,focus?.[1] ?? -1,bell,...cards,+lit,...tries.flat()];
}
