"use client";

import { Choices, Notebook, Range, useExperiment } from "@/viz/kit/Notebook";
import { conv2d, grid } from "./model";
import { edgeStencil, glyph, inspectPatch, painted, sampled, togglePixel } from "./stencil";

const spec = { r: [0, -1, 5, 1], c: [1, -1, 5, 1], stride: [1, 1, 2, 1], pad: [0, 0, 1, 1], relu: [1, 0, 1, 1], rotation: [0, 0, 3, 1], product: [2, 0, 8, 1], brush: [0, 0, 2 ** 49 - 1, 1] } as const;
const turn = (kernel: readonly number[]) => kernel.map((_, i) => kernel[(2 - i % 3) * 3 + Math.floor(i / 3)]);

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, [{}, { r: 4, c: 3 }, { stride: 2 }, { pad: 1, r: -1, c: -1 }, { rotation: 2 }]);
  const {r, c, stride, pad, relu, rotation, product, brush} = state;
  const kernel = Array.from({length: rotation}).reduce<readonly number[]>((k) => turn(k), edgeStencil);
  const image = grid(7, 7, (i, j) => painted(brush, i * 7 + j) ? 1 - glyph.data[i * 7 + j] : glyph.data[i * 7 + j]);
  const { inputs, products, sum } = inspectPatch(image, kernel, r, c);
  const live = sampled(r, c, stride, pad, 7);
  const out = conv2d(image, kernel, stride, pad);
  const activated = (v: number) => relu ? Math.max(0, v) : v;
  const plottedCell = (i: number, j: number) => i === r + Math.floor(product / 3) && j === c + product % 3;
  return <Notebook question="What travels with a filter when you slide it?" reset={reset}
    controls={<div className="nb-stack">
      <Range label="Slide stencil across columns" value={c} min={-1} max={5} step={1} onChange={(c) => set({c})} />
      <Range label="Slide stencil across rows" value={r} min={-1} max={5} step={1} onChange={(r) => set({r})} />
      <Choices label="Stride" options={["1", "2"]} value={stride - 1} onChange={(i) => set({stride: i + 1})} />
      <Choices label="Zero padding" options={["None", "1 cell"]} value={pad} onChange={(pad) => set({pad})} />
      <Choices label="Activation" options={["Signed output", "ReLU"]} value={relu} onChange={(relu) => set({relu})} />
      <button onClick={() => set({rotation: (rotation + 1) % 4})}>Rotate stencil 90°</button>
      <Range label="Product cell" value={product + 1} min={1} max={9} step={1} onChange={(i) => set({product: i - 1})} />
      <button onClick={() => {
        const i = r + Math.floor(product / 3), j = c + product % 3;
        if (i >= 0 && i < 7 && j >= 0 && j < 7) set({brush: togglePixel(brush, i * 7 + j)});
      }} disabled={r + Math.floor(product / 3) < 0 || r + Math.floor(product / 3) > 6 || c + product % 3 < 0 || c + product % 3 > 6}>Toggle selected source pixel</button>
    </div>}
    reading={<p>Source corner ({r}, {c}), counting from zero. Product {product + 1}: {inputs[product]} × {kernel[product]} = {products[product]}. {live ? `Signed sum ${sum} → output ${activated(sum)}.` : `Skipped at this stride or padding. A probe here would sum to ${sum}.`}</p>}
    working={<p>Each output is Σ Kᵢⱼ X[r+i,c+j]. This is cross-correlation, with the displayed stencil applied directly. Outside the source the input is zero. The output side is floor((7 + 2p − 3)/s) + 1. ReLU clips negative sums to zero after multiplication.</p>}>
    <svg viewBox="0 0 360 199" onClick={(event) => {
      const box = event.currentTarget.getBoundingClientRect();
      const x = (event.clientX - box.left) * 360 / box.width, y = (event.clientY - box.top) * 199 / box.height;
      if (x >= 26 && x < 166 && y >= 35 && y < 175) {
        set({r: Math.min(5, Math.max(-pad, Math.floor((y - 35) / 20) - 1)), c: Math.min(5, Math.max(-pad, Math.floor((x - 26) / 20) - 1))});
      } else if (x >= 220 && x < 220 + out.cols * 17 && y >= 35 && y < 35 + out.rows * 20) {
        set({r: Math.floor((y - 35) / 20) * stride - pad, c: Math.floor((x - 220) / 17) * stride - pad});
      }
    }} role="img" aria-label={`Outlined stencil at source row ${r}, column ${c}. Signed sum ${sum}. ${live ? "Sampled." : "Skipped."}`}>
      <text x="21" y="19" fontSize="14">Tap source or output</text><text x="220" y="19" fontSize="14">Output {out.rows}×{out.cols}</text>
      {Array.from(image.data, (v, i) => <rect key={i} x={26 + i % 7 * 20} y={35 + Math.floor(i / 7) * 20} width="20" height="20"
        fill={v ? "#382e27" : "#f3eadb"} stroke="#a8998a" />)}
      <rect x={26 + c * 20} y={35 + r * 20} width="60" height="60" fill="none" stroke="#a74733" strokeWidth="3" strokeDasharray={live ? undefined : "5 3"} />
      <rect x={28 + (c + product % 3) * 20} y={37 + (r + Math.floor(product / 3)) * 20} width="16" height="16" fill="none" stroke="#a74733" strokeDasharray="3 2" />
      {Array.from(out.data, (v, i) => {
        const row = Math.floor(i / out.cols), col = i % out.cols;
        const active = r === row * stride - pad && c === col * stride - pad;
        const x = 220 + col * 17, y = 35 + row * 20;
        return <g key={i}><rect x={x} y={y} width="17" height="20" fill={active ? "#e7ba95" : "#f3eadb"} stroke={active ? "#a74733" : "#a8998a"} />
          <text x={x + 8.5} y={y + 15} fontSize="13" textAnchor="middle">{activated(v)}</text></g>;
      })}
    </svg>
    <div className="nb-row" style={{justifyContent: "center", alignItems: "center"}}>
      <table aria-label="Stencil products" style={{flex: "1 1 200px"}}><caption>Patch × weight = product</caption><tbody>
        {[0, 1, 2].map((i) => <tr key={i}>{[0, 1, 2].map((j) => {
          const n = 3 * i + j;
          return <td key={j}><button aria-pressed={plottedCell(r + i, c + j)} onClick={() => set({product: n})}>{inputs[n]} × {kernel[n]} = {products[n]}</button></td>;
        })}</tr>)}
      </tbody></table>
      <p><strong>Σ {sum}</strong> → {live ? activated(sum) : "skipped"}</p>
    </div>
    <label>Jump to sampled output <select value={live ? `${r},${c}` : ""} onChange={(e) => {
      if (!e.target.value) return;
      const [r, c] = e.target.value.split(",").map(Number);
      set({r, c});
    }}><option value="">Stencil position skipped</option>{Array.from(out.data, (_, i) => {
      const iRow = Math.floor(i / out.cols), iCol = i % out.cols;
      return <option key={i} value={`${iRow * stride - pad},${iCol * stride - pad}`}>Row {iRow}, column {iCol}</option>;
    })}</select></label>
  </Notebook>;
}
