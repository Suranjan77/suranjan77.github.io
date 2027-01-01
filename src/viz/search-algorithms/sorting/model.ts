/** One round of a sort: how many compares it made, how many it could have made, and the cards afterwards. */
export type Check = { pair: [number, number]; before: number[] };
export type Round = { checks: Check[]; compares: number; most: number; cards: number[] };

export function insertion(start: readonly number[]): Round[] {
  const cards = [...start];
  return cards.slice(1).map((_, k) => {
    const card = cards[k + 1];
    const checks: Check[] = [];
    let place = k + 1;
    while (place > 0) {
      const before = [...cards];
      before[place] = card;
      checks.push({ pair: [cards[place - 1], card], before });
      if (cards[place - 1] <= card) break;
      cards[place] = cards[place - 1];
      place--;
    }
    cards[place] = card;
    return { checks, compares: checks.length, most: k + 1, cards: [...cards] };
  });
}

export function selection(start: readonly number[]): Round[] {
  const cards = [...start];
  return cards.slice(1).map((_, k) => {
    const checks: Check[] = [];
    let least = k;
    for (let i = k + 1; i < cards.length; i++) {
      checks.push({ pair: [cards[least], cards[i]], before: [...cards] });
      if (cards[i] < cards[least]) least = i;
    }
    [cards[k], cards[least]] = [cards[least], cards[k]];
    return { checks, compares: checks.length, most: cards.length - 1 - k, cards: [...cards] };
  });
}

/** It stops after a round without a swap, so the rounds after that make no compares. */
export function bubble(start: readonly number[]): Round[] {
  const cards = [...start];
  let done = false;
  return cards.slice(1).map((_, k) => {
    const most = cards.length - 1 - k;
    const checks: Check[] = [];
    if (done) return { checks, compares: 0, most, cards: [...cards] };
    let swapped = false;
    for (let i = 0; i < most; i++) {
      checks.push({ pair: [cards[i], cards[i + 1]], before: [...cards] });
      if (cards[i] <= cards[i + 1]) continue;
      [cards[i], cards[i + 1]] = [cards[i + 1], cards[i]];
      swapped = true;
    }
    done = !swapped;
    return { checks, compares: checks.length, most, cards: [...cards] };
  });
}

export const total = (rounds: readonly Round[]) => rounds.reduce((sum, round) => sum + round.compares, 0);

/** Take the card at one place out and put it in at another. */
export function moveCard(cards: readonly number[], from: number, to: number): number[] {
  const next = [...cards];
  next.splice(Math.max(0, Math.min(cards.length - 1, to)), 0, ...next.splice(from, 1));
  return next;
}

/** The card with the most larger cards in front of it. A bubble round takes it past only one of them. */
export function slowest(cards: readonly number[]) {
  return cards.map((card, i) => ({ card, larger: cards.slice(0, i).filter(other => other > card).length }))
    .reduce((worst, next) => (next.larger > worst.larger ? next : worst));
}
