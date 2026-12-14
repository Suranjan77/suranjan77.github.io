"use client";

import { useId, useMemo, type PointerEvent } from "react";
import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { fixtureHardFit, marginFixture, projectContacts, signedMargin, trainSvm, weights } from "./model";

const spec = { extra: [4, -3, 4, .05], angle: [0, -90, 90, 1], offset: [0, -1.5, 1.5, .05], mode: [0, 0, 1, 1], penalty: [1, .05, 2, .05], point: [4, 0, 4, 1], reference: [4, -3, 4, .05] } as const;
const presets = [{}, { extra: 1 }, { extra: -2.5, mode: 1 }, { extra: 1, offset: .6 }, { angle: 75 }];
const fmt = (v: number) => v.toFixed(3);
const x = (v: number) => 171 + v * 33;
const y = (v: number) => 113 - v * 33;
const rowId = (i: number) => String.fromCharCode(65 + i);

export default function Explorer() {
  const clip = useId();
  const { state, set, reset } = useExperiment(spec, presets);
  const points = useMemo(() => marginFixture(state.extra), [state.extra]);
  const soft = useMemo(() => trainSvm(points, { id: "linear", gamma: 1, degree: 1 }, state.penalty), [points, state.penalty]);
  const contacts = projectContacts(points, state.angle);
  const pinned = projectContacts(marginFixture(state.reference), state.angle);
  const hard = fixtureHardFit(state.extra);
  const candidateCenter = contacts.center + state.offset;
  const [nx, ny] = contacts.normal;
  const [wx, wy] = weights(soft);
  const softLength = Math.hypot(wx, wy);
  const point = points[state.point];
  const canonical = state.mode === 1
    ? { wx, wy, b: soft.b }
    : contacts.gap > 1e-12 ? { wx: 2 * nx / contacts.gap, wy: 2 * ny / contacts.gap, b: -2 * candidateCenter / contacts.gap } : null;
  const result = canonical && signedMargin(point.c, canonical.wx * point.x + canonical.wy * point.y + canonical.b);
  const contactTicks = [contacts.lower, contacts.upper];

  function moveExtra(event: PointerEvent<SVGGElement>) {
    const transform = event.currentTarget.ownerSVGElement?.getScreenCTM()?.inverse();
    if (!transform) return;
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform);
    set({ extra: (at.x - x(0)) / 33, point: 4 });
  }

  function stripe(normalX: number, normalY: number, at: number, color: string, dash?: string) {
    return <line x1={x(at * normalX + 10 * normalY)} y1={y(at * normalY - 10 * normalX)} x2={x(at * normalX - 10 * normalY)} y2={y(at * normalY + 10 * normalX)} stroke={color} strokeWidth="2" strokeDasharray={dash} />;
  }

  return <Notebook question="Which point stops the gap from getting any wider?" reset={reset}
    controls={<>
      <Range label="Pull point E inward" value={state.extra} min={-3} max={4} step={.05} onChange={extra => set({ extra })} />
      <Range label="Rotate the candidate normal" value={state.angle} min={-90} max={90} step={1} format={n => `${n}°`} onChange={angle => set({ angle })} />
      <Range label="Offset the candidate separator" value={state.offset} min={-1.5} max={1.5} step={.05} onChange={offset => set({ offset })} />
      <button onClick={() => set({ reference: state.extra })}>Pin current contact</button>
      <Choices label="Compare with a fitted separator" options={["Exact hard fit", "Soft fit"]} value={state.mode} onChange={mode => set({ mode })} />
      {state.mode === 1 && <Range label="Slack penalty (C)" value={state.penalty} min={.05} max={2} step={.05} onChange={penalty => set({ penalty })} />}
      <label>Inspect constraint <select value={state.point} onChange={event => set({ point: Number(event.target.value) })}>{points.map((p, i) => <option key={i} value={i}>{rowId(i)} · label {p.c === 1 ? "+1" : "−1"}</option>)}</select></label>
    </>}
    reading={<>
      <p>Candidate projected gap <strong>{fmt(contacts.gap)}</strong>. {contacts.gap <= 1e-12 ? "These projections overlap or touch." : state.offset === 0 ? "The centred candidate fits between the contact lines." : "Offsetting the separator violates at least one margin constraint at this width."}</p>
      <p>{state.mode === 1 ? `Soft fit: ${softLength > 1e-7 ? `gutter ${fmt(2 / softLength)}` : "zero normal and no finite gutter"}. Supports above 10⁻⁷: ${soft.alpha.flatMap((a, i) => a > 1e-7 ? [rowId(i)] : []).join(", ") || "none"}.` : hard ? `Exact hard fit: horizontal normal and gutter ${fmt(hard.gap)}.` : "The class hulls intersect. No hard fit exists in any direction."}</p>
      {result && <p>{rowId(state.point)} · {state.mode === 1 ? "soft fit" : "candidate"} margin {fmt(result.margin)}, slack {fmt(result.slack)} · {result.prediction === point.c ? "correct class" : "wrong class"}</p>}
    </>}
    working={<p>Each constraint uses mᵢ = yᵢ(w · xᵢ + b) and slack max(0, 1 − mᵢ). The hard fit minimises ½‖w‖² with all mᵢ ≥ 1. In this fixture both hulls meet the same horizontal slice, so their nearest distance is exactly the horizontal gap. The soft fit adds CΣslack and uses deterministic SMO with numerical tolerance 10⁻⁴. A positive margin below 1 still predicts the correct class.</p>}>
    <figure>
      <svg viewBox="0 0 350 325" role="img" aria-label={`Two classes and projected contacts at ${fmt(contacts.lower)} and ${fmt(contacts.upper)}. Pinned positive contact ${fmt(pinned.upper)}.`}>
        <defs><clipPath id={clip}><rect x="14" y="13" width="318" height="194" /></clipPath></defs>
        <rect x="14" y="13" width="318" height="194" fill="#fff9eb" stroke="#ad9c85" />
        <g clipPath={`url(#${clip})`}>
          {[-4,-3,-2,-1,0,1,2,3,4].map(t => <line key={t} x1={x(t)} x2={x(t)} y1="13" y2="207" stroke="#e0d2c1" />)}
          {contactTicks.map((at, i) => <g key={i}>{stripe(nx, ny, at, "#74695a", "4 4")}</g>)}
          {contacts.gap > 1e-12 && stripe(nx, ny, candidateCenter, "#382e27")}
          {state.mode === 0 && hard && stripe(1, 0, -hard.b / hard.wx, "#25594e", "8 4")}
          {state.mode === 1 && softLength > 1e-7 && <>
            {stripe(wx / softLength, wy / softLength, -soft.b / softLength, "#25594e", "8 4")}
            {[-1, 1].map(level => <g key={level}>{stripe(wx / softLength, wy / softLength, (level - soft.b) / softLength, "#25594e", "2 4")}</g>)}
          </>}
        </g>
        {points.map((p, i) => <g key={i} transform={`translate(${x(p.x)},${y(p.y)})`}>
          {(i === state.point || state.mode === 1 && soft.alpha[i] > 1e-7) && <circle r="9" fill="none" stroke="#382e27" strokeWidth="1.5" />}
          {p.c ? <circle r="4.5" fill="#25594e" /> : <rect x="-4.5" y="-4.5" width="9" height="9" fill="#a44a34" />}
          <text x="8" y="-8" fontSize="14">{rowId(i)}</text>
          {i === 4 && <g onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); moveExtra(event); }}
            onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) moveExtra(event); }}>
            <circle r="22" fill="transparent" style={{ touchAction: "none", cursor: "ew-resize" }} />
          </g>}
        </g>)}
        <text x="15" y="230" fontSize="15">Contact projections along candidate normal</text>
        <line x1="25" x2="315" y1="262" y2="262" stroke="#74695a" />
        <line x1={x(pinned.upper)} x2={x(pinned.upper)} y1="245" y2="277" stroke="#74695a" strokeDasharray="3 3" />
        <line x1={x(contacts.lower)} x2={x(contacts.upper)} y1="262" y2="262" stroke={contacts.gap > 1e-12 ? "#382e27" : "#933e28"} strokeWidth="4" strokeDasharray={contacts.gap > 1e-12 ? undefined : "3 3"} />
        <rect x={x(contacts.lower) - 4.5} y="257.5" width="9" height="9" fill="#a44a34" />
        <circle cx={x(contacts.upper)} cy="262" r="5" fill="#25594e" />
        <text x="25" y="293" fontSize="14">■ −1 contact {fmt(contacts.lower)}</text>
        <text x="325" y="293" textAnchor="end" fontSize="14">● +1 contact {fmt(contacts.upper)}</text>
        <text x="25" y="316" fontSize="14">Dashed tick · pinned +1 contact {fmt(pinned.upper)}</text>
      </svg>
      <figcaption>Drag E horizontally or use the labelled range. Solid separator: candidate. Long dashes: fitted separator. The fitted direction is independent of the candidate direction. {contacts.gap <= 1e-12 && "The projection contacts touch or overlap, leaving no candidate gutter."}</figcaption>
    </figure>
  </Notebook>;
}
