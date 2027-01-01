import { compareRows, lookup } from "./experiment";

export function sights(replay: number) {
  const [wide, close, shot] = [[2, 0, 1], [1, 1, 2], [2, 1, 0]][replay % 3];
  return [
    { row: 0, other: 1, angle: 0, target: wide },
    { row: 3, other: 4, angle: 90, target: close },
    { row: 0, other: 1, angle: 45, target: shot },
  ];
}

export function aligned(row: number, other: number, scale: number, angle: number, goal: ReturnType<typeof sights>[number]) {
  const rows = lookup(scale);
  return row === goal.row && other === goal.other && scale === 1 &&
    Math.abs(compareRows(rows[row], rows[other], angle).screen - goal.target) < .035;
}

export function input(phone: boolean, row: number, other: number, scale: number, angle: number, dial: number, won: boolean, target: number, fired = false) {
  return [+phone, row, other, angle, dial, +won, target, ...lookup(scale).flat(), +fired];
}
