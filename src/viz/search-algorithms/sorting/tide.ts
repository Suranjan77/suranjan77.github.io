import { bubble, insertion, moveCard, selection, total } from "./model";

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

// Each frame holds the eight card positions by identity, followed by the pair read at this check.
export function machine(cards: number[], pass: number, from: number, tick: number, phone: boolean, won: boolean, pick: number, hide = false, check = 0) {
  const positions = (deck: number[]) => ordered.map(card => deck.indexOf(card));
  const input = [+phone, pass, tick, +won, pick, ...positions(cards)];
  for (const rounds of sorts(cards)) {
    const limit = input.length + 294;
    const steps = rounds.flatMap(r => r.checks);
    const end = total(rounds.slice(0, pass)), prior = total(rounds.slice(0, Math.max(0, pass - 1)));
    const goal = check ? Math.min(end, prior + check) : end;
    input.push(hide ? 0 : steps.length, goal, total(rounds.slice(0, from)), prior);
    for (let i = 0; i <= steps.length; i++) {
      const deck = steps[i]?.before ?? rounds[6].cards;
      input.push(...positions(deck), ...(steps[i - 1]?.pair ?? [0, 0]));
    }
    while (input.length < limit) input.push(0);
  }
  return input;
}
