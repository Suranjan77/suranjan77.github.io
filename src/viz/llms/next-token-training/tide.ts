import { tokenLoss } from "./experiment";

export const first = [.5, .05, .25];
export const score = (chances: number[], masked = false) => tokenLoss([...chances, 0, 0], [!masked, !masked, !masked, false, false]);

export function vessels(replay: number) {
  const rare = replay % 3;
  const chances = [.4, .4, .4];
  chances[[1, 2, 0][rare]] = .05;
  const mix = [.5, .25, .8];
  mix[rare] = .1;
  return [
    { start: [first, [.6, .1, .25], [.75, .2, .4]][rare], limit: 0 },
    { start: mix, limit: 1 },
    { start: chances, limit: 1.2 },
  ];
}

export function safe(values: number[], seen: number, shared: boolean, masked: boolean, limit: number) {
  const { mean } = score(values, masked);
  return seen === 3 && shared && mean !== null && (!limit || mean <= limit);
}

export function input(phone: boolean, chances: number[], seen: number, selected: number, masked: boolean, pad: boolean, share: boolean, limit: number, won: boolean) {
  return [+phone, seen, selected, +masked, +pad, +share, limit, +won, ...chances, ...first];
}
