/** The programs on the page: where a student starts, the hints, and the ones to beat. */

/** A gap for the student to fill in. */
export const GAP = "____";
export const gapLine = (code: string) => code.split("\n").findIndex((l) => l.includes(GAP)) + 1;

export const PAIRS_START = `def find_twin(cards):
    for i in range(len(cards)):
        for j in range(____):
            if cards[i] == ____:
                return j, i
`;

export const PAIRS_WAY = `def find_twin(cards):
    for i in range(len(cards)):
        for j in range(i):
            if cards[i] == cards[j]:
                return j, i
`;

export const TRAYS_START = `def find_twin(cards):
    trays = new_trays(10)
    for card in cards:
        tray = trays[____]
        for other in tray:
            if other == ____:
                return other.place, card.place
        tray.append(card)
`;

export const TRAYS_WAY = `def find_twin(cards):
    trays = new_trays(10)
    for card in cards:
        tray = trays[card.number % 10]
        for other in tray:
            if other == card:
                return other.place, card.place
        tray.append(card)
`;

export type Rival = { id: string; name: string; code: string; checks: string; skips: string };
export const RIVALS: Rival[] = [
  {
    id: "neighbours", name: "Program A",
    checks: "Each card is compared only with its neighbour on the left.",
    skips: "The expression i - 1 always picks a neighbour. A gap of two or more positions hides a match.",
    code: `def find_twin(cards):
    for i in range(1, len(cards)):
        if cards[i] == cards[i - 1]:
            return i - 1, i
`,
  },
  {
    id: "last", name: "Program B",
    checks: "Only positions 0 through 6 take part in the search.",
    skips: "The outer loop stops before position 7. The last card never gets checked.",
    code: `def find_twin(cards):
    for i in range(len(cards) - 1):
        for j in range(i):
            if cards[i] == cards[j]:
                return j, i
`,
  },
  {
    id: "first", name: "Program C",
    checks: "The inner loop starts at 1.",
    skips: "Starting j at 1 leaves out position 0. The first card never gets checked.",
    code: `def find_twin(cards):
    for i in range(len(cards)):
        for j in range(1, i):
            if cards[i] == cards[j]:
                return j, i
`,
  },
];

export const oneLine = (store: "list" | "set") => `def find_twin(cards):
    seen = ${store === "list" ? "[]" : "set()"}
    for card in cards:
        if card in seen:
            return card
        seen.${store === "list" ? "append" : "add"}(card)
`;
