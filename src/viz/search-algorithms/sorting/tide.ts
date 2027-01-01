import { bubble, insertion, moveCard, selection, total } from "./model";

// 512 dynamics cells followed by the 160 × 70 wave heights.
export const cells = 512 + 160 * 70;
export const ordered = [1, 2, 3, 4, 5, 6, 7, 8];
export const names = ["Insertion", "Selection", "Bubble"];
export const sorts = (cards: number[]) => [insertion, selection, bubble].map(sort => sort(cards));
export const cost = (cards: number[]) => sorts(cards).map(total);

export function job(replay: number, round: number) {
  const card = 1 + replay % 3;
  const start = round === 0 ? moveCard(ordered, card - 1, 7) : [...ordered];
  const places = 4 + replay % 4;
  const cap = 13 - replay % 2;
  const budget = cost(moveCard(ordered, 0, places))[2];
  const won = (cards: number[], pass: number) => {
    const [first, , last] = cost(cards);
    return round === 0 ? first === 7 && last === 7 : round === 1 ? first <= cap && last === 28
      : pass === 7 && last === budget && first === 6 + places;
  };
  return { card, start, cap, budget, places, won };
}

// Each check records the permutation *after* it, the pair just read and
// the length of the stretch certified by completed passes. Slot zero holds
// the input. A stopped Bubble has no phantom checks on later passes.
export function machine(cards: number[], pass: number, from: number, tick: number, phone: boolean, won: boolean, pick: number, hide = false, check = 0) {
  const positions = (deck: number[]) => ordered.map(card => deck.indexOf(card));
  const input = [+phone, pass, tick, +won, pick, ...positions(cards), from];
  sorts(cards).forEach((rounds, lane) => {
    const limit = input.length + 4 + 29 * 11;
    const end = total(rounds.slice(0, pass)), prior = total(rounds.slice(0, Math.max(0, pass - 1)));
    let sorted = lane === 0 ? 1 : 0;
    input.push(hide ? 0 : total(rounds), check ? Math.min(end, prior + check) : end, total(rounds.slice(0, from)), prior,
      ...positions(cards), 0, 0, sorted);
    rounds.forEach(({ checks, cards: after }, p) => {
      checks.forEach(({ pair }, i) => {
        const next = checks[i + 1];
        if (!next) {
          const stopped = lane === 2 && checks[0].before.every((v, j) => v === after[j]);
          sorted = p === 6 || stopped ? 8 : p + (lane === 0 ? 2 : 1);
        }
        input.push(...positions(next?.before ?? after), ...pair, sorted);
      });
    });
    while (input.length < limit) input.push(0);
  });
  return input;
}