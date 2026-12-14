import { pulse, rnnStates } from "./model";

export function memoryTrace(forget: number, time: number, mode: number) {
  const trace = [{ c: 1, h: Math.tanh(1), f: 1, o: 1 }];
  for (let t = 1; t < 8; t++) {
    const f = t !== time ? forget : mode === 2 ? 0 : mode === 3 ? 1 : forget;
    const o = t === time && mode === 1 ? 0 : 1;
    const c = trace[t - 1].c * f;
    trace.push({ c, h: o * Math.tanh(c), f, o });
  }
  return trace;
}

export const recurrentPulse = (weight: number) => rnnStates(weight, 1, pulse(7), "tanh");
