import { train } from "./experiment";

export function jobs(replay: number) {
  return [["lolo", "bamboo bamboo", "ink ink ink"], ["aaaa", "sssss", "oooooo"], ["aaabaa", "mmmmmm", "xxx xx"]].map(row => {
    const corpus = row[replay % row.length];
    return { corpus, target: train(corpus, 1).tokens.length };
  });
}

export function input(narrow: boolean, corpus: string, passes: number, inspect: number, won: boolean, blind = false, stock = 0, at = 0) {
  const { tokens, options } = train(corpus, passes);
  const pair = options[inspect] ?? options[0];
  let n = 0;
  return [+narrow, +won, stock, at, Array.from(corpus).length, ...tokens.flatMap((token, i) =>
    Array.from(token, (_, j) => {
      ++n;
      const seam = j + 1 === Array.from(token).length && i + 1 < tokens.length;
      const kind = !seam ? 0 : !pair?.seams.includes(n) ? 1 : blind ? 4 : pair.consumed.includes(n) ? 2 : 3;
      return [i + 1, kind];
    }).flat())];
}
