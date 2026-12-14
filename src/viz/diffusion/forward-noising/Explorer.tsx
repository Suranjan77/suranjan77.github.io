"use client";

import { useMemo } from "react";
import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { alphaAt, chainStepAt, chainSteps, fixtureIndex, forwardChain, noiseField, pencil, pixelTerms, side } from "./pixels";

const spec = { t: [0.25, 0, 1, 0.01], r: [24, 0, 47, 1], c: [24, 0, 47, 1], seed: [19, 0, 999, 1], fixture: [1, 0, 1, 1], schedule: [0, 0, 1, 1], clean: [0, 0, 1, 1], chainMode: [0, 0, 1, 1], pinMode: [0, 0, 1, 1], pin: [fixtureIndex, 0, 2303, 1], pinT: [0, 0, 1, 0.01], pinSeed: [19, 0, 999, 1], pinFixture: [1, 0, 1, 1], pinSchedule: [0, 0, 1, 1] } as const;
const fmt = (n: number) => Number(n.toFixed(4)).toString();

export default function Explorer() {
  const {state, set, reset} = useExperiment(spec, [{t: 0}, {}, {t: 0.5}, {schedule: 1}, {fixture: 0, seed: 20}]);
  const { t, r, c, seed, fixture, schedule, clean, pin, pinT, pinSeed, pinFixture, pinSchedule, chainMode, pinMode } = state;
  const i = r * side + c;
  const chain = forwardChain(i, seed, t, schedule);
  const {field, image, alpha} = useMemo(() => {
    const alpha = alphaAt(chainMode ? chainStepAt(t) / chainSteps : t, schedule);
    const field = noiseField(seed, !!fixture);
    const image = clean ? pencil : pencil.map((v, n) =>
      chainMode ? forwardChain(n, seed, t, schedule).value : pixelTerms(v, field[n], alpha).value);
    return {field, image, alpha};
  }, [clean, chainMode, seed, t, schedule, fixture]);
  const terms = chainMode ? chain : pixelTerms(pencil[i], field[i], alpha);
  const pinned = pinMode
    ? forwardChain(pin, pinSeed, pinT, pinSchedule)
    : pixelTerms(pencil[pin], noiseField(pinSeed, !!pinFixture)[pin], alphaAt(pinT, pinSchedule));
  const rows = [["Signal", terms.signal], ["Noise", terms.noise], ["Sum", terms.value]] as const;
  const scale = 88 / Math.max(1, ...rows.map(([, n]) => Math.abs(n)));
  return <Notebook question="Which two terms make the selected noisy pixel?" reset={reset}
    controls={<div className="nb-stack">
      <Range label="Scrub noise level t" value={t} min={0} max={1} step={0.01} onChange={(t) => set({t})} />
      <Choices label="Noise process" options={["Fixed-noise marginal", "Markov chain"]} value={chainMode} onChange={(chainMode) => set({chainMode})} />
      <Choices label="Image view" options={["Noised", "Clean"]} value={clean} onChange={(clean) => set({clean})} />
      <Choices label="Cumulative schedule" options={["Linear A", "Cosine-squared A"]} value={schedule} onChange={(schedule) => set({schedule})} />
      <Range label="Pixel row" value={r} min={0} max={47} step={1} onChange={(r) => set({r})} />
      <Range label="Pixel column" value={c} min={0} max={47} step={1} onChange={(c) => set({c})} />
      <button onClick={() => set({pin: i, pinT: t, pinSeed: seed, pinFixture: fixture, pinSchedule: schedule, pinMode: chainMode})}>Pin pixel and time</button>
      <button onClick={() => set({seed: (seed + 1) % 1000, fixture: 0})}>Resample noise</button>
    </div>}
    reading={<p>Pixel ({r}, {c}): {fmt(terms.a)} × {fmt(chainMode ? chain.previous : pencil[i])} + {fmt(terms.b)} × {fmt(chainMode ? chain.innovation : field[i])} = {fmt(terms.value)} before display clipping. A = {fmt(alpha)}. {chainMode ? `Chain step ${chain.step} of 20.` : fixture && i === fixtureIndex ? "This pixel uses a constructed noise value −1." : `Gaussian field seed ${seed}.`} Pinned {pinMode ? "chain" : "marginal"} pixel ({Math.floor(pin / side)}, {pin % side}) at t = {pinT} keeps {fmt(pinned.signal)} + {fmt(pinned.noise)} = {fmt(pinned.value)} from seed {pinSeed}.</p>}
    working={<p>The marginal is xₜ = √Aₜ x₀ + √(1−Aₜ) ε. Unit-variance SNR is {alpha === 1 ? "infinite" : fmt(alpha / (1 - alpha))}. Its scrub reuses the same ε across levels. The Markov view advances through 20 knots and uses fresh Gaussian innovations: xₖ = √αₖ xₖ₋₁ + √(1−αₖ) εₖ with αₖ = Aₖ/Aₖ₋₁. Its breakdown shows the final transition at the selected knot.</p>}>
    <svg viewBox="0 0 360 258" style={{maxWidth: 485, marginInline: "auto"}} role="img" onClick={(event) => {
      const box = event.currentTarget.getBoundingClientRect();
      const c = Math.floor(((event.clientX - box.left) * 360 / box.width - 76) / 4.3);
      const r = Math.floor(((event.clientY - box.top) * 258 / box.height - 4) / 4.3);
      if (r >= 0 && r < side && c >= 0 && c < side) set({r, c});
    }} aria-label={`Rose drawing with pixel ${r}, ${c} selected. Signed signal ${fmt(terms.signal)}, noise ${fmt(terms.noise)}, sum ${fmt(terms.value)}.`}>
      <g transform="translate(76 4) scale(4.3)" shapeRendering="crispEdges">
        {image.map((value, n) => <rect key={n} x={n % side} y={Math.floor(n / side)} width="1" height="1" fill="#382e27" opacity={Math.min(1, Math.max(0, (value + 1) / 2))} />)}
        <rect x={pin % side - 1} y={Math.floor(pin / side) - 1} width="3" height="3" fill="none" stroke="#f3eadb" strokeWidth=".32" />
        <rect x={c - 0.7} y={r - 0.7} width="2.4" height="2.4" fill="none" stroke="#dc6a4c" strokeWidth=".45" />
      </g>
      <text x="180" y="230" fontSize="16" textAnchor="middle">{clean ? "Clean drawing" : chainMode ? `Chain step ${chain.step} of 20` : "Noised drawing"} · seed {seed}</text>
      <text x="180" y="250" fontSize="14" textAnchor="middle">Tap to select · ({r}, {c}) · pale square is pinned</text>
    </svg>
    <svg viewBox="0 0 360 105" role="img" aria-label="Shared-zero signed pixel terms, with display clipping omitted.">
      <path d="M180 4V99" stroke="#382e27" strokeDasharray="2 2" />
      {rows.map(([label, value], j) => <g key={label}>
        <text x="12" y={20 + 31 * j} fontSize="15">{label}</text>
        <path d={`M180 ${16 + 31 * j}h${value * scale}`} stroke={j === 1 ? "#a74733" : "#48676b"} strokeWidth="7" />
        <circle cx={180 + value * scale} cy={16 + 31 * j} r="3" fill="#382e27" />
        <text x="344" textAnchor="end" y={20 + 31 * j} fontSize="15">{fmt(value)}</text>
      </g>)}
    </svg>
  </Notebook>;
}
