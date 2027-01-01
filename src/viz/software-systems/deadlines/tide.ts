import { deadline, schedule } from "./model";

export function shift(round: number, replay: number) {
  const i = replay % 4;
  const target = round === 0 ? deadline : round === 1 ? [75,68,71,64][i] : [62,73,59,67][i];
  const medium = round === 0 ? [60,75,56,69][i] : round === 1 ? [55,50,41,48][i] : [44,42,39,36][i];
  return {
    target, start: { medium, lend: +(round === 1) },
    wins: (result: ReturnType<typeof schedule>, sent: boolean) =>
      round === 0 ? result.remaining >= 0 : result.finish === target && (round === 1 || sent),
  };
}
