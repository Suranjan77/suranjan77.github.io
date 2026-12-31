"use client";

import { useRef, useState, type CSSProperties, type PointerEvent, type PointerEventHandler, type ReactNode } from "react";
import { useExperiment } from "@/viz/kit/Notebook";
import { Ask } from "@/viz/kit/Tips";
import { useHydrated } from "@/viz/kit/urlStore";
import { conv2d, type Kernel } from "./model";
import { drawGlyph, edgeStencil, inspectPatch, sampled, togglePixel } from "./stencil";
import styles from "./explorer.module.css";

const spec = {
  r: [0, -1, 5, 1], c: [1, -1, 5, 1], stride: [1, 1, 2, 1], pad: [0, 0, 1, 1],
  relu: [1, 0, 1, 1], rotation: [0, 0, 3, 1], product: [2, 0, 8, 1], brush: [0, 0, 2 ** 49 - 1, 1],
} as const;
const presets = [{}, { r: 4, c: 3 }, { stride: 2 }, { pad: 1, r: -1, c: -1 }, { rotation: 2 }];
const directions = [
  ["right column", "left column", "vertical"],
  ["bottom row", "top row", "horizontal"],
  ["left column", "right column", "vertical"],
  ["top row", "bottom row", "horizontal"],
] as const;
const arrowOffsets = new Map<string, [number, number]>([
  ["ArrowUp", [-1, 0]], ["ArrowDown", [1, 0]], ["ArrowLeft", [0, -1]], ["ArrowRight", [0, 1]],
]);
const turn = (kernel: Kernel) => kernel.map((_, i) => kernel[(2 - i % 3) * 3 + Math.floor(i / 3)]);
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const signed = (value: number) => value < 0 ? "−" + Math.abs(value) : value > 0 ? "+" + value : "0";
const address = (row: number, col: number) => "row " + (row + 1) + ", column " + (col + 1);
const gridVars = (side: number) => ({ "--side": side } as CSSProperties);

type Pixel = {
  label: string;
  value: number;
  showValue: boolean;
  padding?: boolean;
  patch?: boolean;
  product?: boolean;
  selected?: boolean;
  edited?: boolean;
  twin?: boolean;
};

type DragHandlers = Partial<Record<"onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel", PointerEventHandler<HTMLDivElement>>>;

/** One tab stop per image. The arrow keys move in the same directions as the picture. */
function PixelGrid({ label, instructions, side, cells, active, onPick, onNavigate, drag, overlay }: {
  label: string;
  instructions: string;
  side: number;
  cells: Pixel[];
  active: number;
  onPick: (row: number, col: number) => void;
  onNavigate?: (row: number, col: number) => void;
  drag?: DragHandlers;
  overlay?: ReactNode;
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const focusIndex = clamp(cursor ?? active, 0, cells.length - 1);
  return (
    <div className={styles.grid} role="grid" aria-label={label} aria-describedby={instructions} style={gridVars(side)}
      ref={grid} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setCursor(null);
      }}
      {...drag}>
      {Array.from({ length: side }, (_, row) => (
        <div key={row} role="row" className={styles.row}>
          {cells.slice(row * side, (row + 1) * side).map((cell, col) => {
            const index = row * side + col;
            return (
              <button key={col} type="button" role="gridcell" tabIndex={index === focusIndex ? 0 : -1}
                aria-label={cell.label} aria-selected={cell.selected ?? false}
                data-index={index} data-tone={cell.value > 0 ? "positive" : cell.value < 0 ? "negative" : "zero"}
                data-padding={cell.padding} data-patch={cell.patch} data-product={cell.product}
                data-edited={cell.edited} data-twin={cell.twin} className={styles.pixel}
                onClick={() => onPick(row, col)} onFocus={() => setCursor(index)}
                onKeyDown={event => {
                  const offset = arrowOffsets.get(event.key);
                  if (!offset) return;
                  event.preventDefault();
                  const y = clamp(row + offset[0], 0, side - 1);
                  const x = clamp(col + offset[1], 0, side - 1);
                  grid.current?.querySelector<HTMLButtonElement>("[data-index='" + (y * side + x) + "']")?.focus({ preventScroll: true });
                  onNavigate?.(y, x);
                }}>
                <svg data-tf-only="" aria-hidden="true" viewBox="0 0 24 24" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
                  <g data-tf={290} data-values={[cell.value, Number(Boolean(cell.padding)), Number(Boolean(cell.edited)), Number(Boolean(cell.twin)), Number(Boolean(cell.selected))].join(" ")} />
                </svg>
                {cell.showValue && <span style={{ position: "relative", zIndex: 1 }}>{cell.value < 0 ? signed(cell.value) : cell.value}</span>}
              </button>
            );
          })}
        </div>
      ))}
      {overlay}
    </div>
  );
}

type Drag = {
  id: number;
  startX: number;
  startY: number;
  fromRow: number;
  fromCol: number;
  moved: boolean;
};

export default function Explorer() {
  const { state, set, reset } = useExperiment(spec, presets);
  const hydrated = useHydrated();
  const [brushMode, setBrushMode] = useState(false);
  const [beforeEdit, setBeforeEdit] = useState<{ mask: number; pixel: number } | null>(null);
  const dragState = useRef<Drag | null>(null);
  const skipClick = useRef(false);
  const { r, c, stride, pad, relu, rotation, product, brush } = state;
  const kernel = Array.from({ length: rotation }).reduce<Kernel>(result => turn(result), edgeStencil);
  const image = drawGlyph(brush);
  const { inputs, products, sum } = inspectPatch(image, kernel, r, c);
  const live = sampled(r, c, stride, pad, image.rows);
  const output = conv2d(image, kernel, stride, pad);
  const activate = (value: number) => relu ? Math.max(0, value) : value;
  const edit = beforeEdit && togglePixel(beforeEdit.mask, beforeEdit.pixel) === brush ? beforeEdit : null;
  const previous = edit ? conv2d(drawGlyph(edit.mask), kernel, stride, pad).data : null;
  const changed = previous ? Array.from(output.data, (value, index) => activate(value) !== activate(previous[index])) : [];
  const changedCount = changed.filter(Boolean).length;
  const sourceSide = image.rows + 2 * pad;
  const productRow = r + Math.floor(product / 3);
  const productCol = c + product % 3;
  const centre = (corner: number) => clamp(corner + 1 + pad, 0, sourceSide - 1);
  const destination = live ? output.cols * ((r + pad) / stride) + (c + pad) / stride : -1;

  function place(row: number, col: number) {
    const nextRow = clamp(row, -pad, image.rows + pad - 3);
    const nextCol = clamp(col, -pad, image.cols + pad - 3);
    if (nextRow !== r || nextCol !== c) set({ r: nextRow, c: nextCol });
  }

  function centreOn(row: number, col: number) {
    place(row - pad - 1, col - pad - 1);
  }

  function paint(row: number, col: number) {
    if (row < 0 || row >= image.rows || col < 0 || col >= image.cols) return;
    const pixel = row * image.cols + col;
    setBeforeEdit({ mask: brush, pixel });
    set({ brush: togglePixel(brush, pixel) });
  }

  function pickSource(row: number, col: number) {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    if (brushMode) paint(row - pad, col - pad);
    else centreOn(row, col);
  }

  const drag: DragHandlers = brushMode ? {} : {
    onPointerDown(event) {
      skipClick.current = false;
      if (event.button !== 0 || !event.isPrimary) return;
      const cell = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-patch='true']");
      if (!cell) return;
      const index = Number(cell.dataset.index);
      dragState.current = {
        id: event.pointerId, startX: event.clientX, startY: event.clientY,
        fromRow: Math.floor(index / sourceSide) - pad - r, fromCol: index % sourceSide - pad - c,
        moved: false,
      };
    },
    onPointerMove(event) {
      const active = dragState.current;
      if (!active || active.id !== event.pointerId) return;
      if (!active.moved) {
        if (Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < 5) return;
        active.moved = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
      const row = Math.floor((event.clientY - top) * sourceSide / height);
      const col = Math.floor((event.clientX - left) * sourceSide / width);
      place(row - pad - active.fromRow, col - pad - active.fromCol);
    },
    onPointerUp: stopDrag,
    onPointerCancel: stopDrag,
  };

  function stopDrag(event: PointerEvent<HTMLDivElement>) {
    if (dragState.current?.id !== event.pointerId) return;
    skipClick.current = dragState.current.moved;
    dragState.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (skipClick.current) setTimeout(() => { skipClick.current = false; }, 0);
  }

  // Another place in the result with the same score. One with the same nine pixels comes first.
  const here = live ? activate(sum) : 0;
  const twins = here ? Array.from(output.data, (raw, index) => {
    const row = Math.floor(index / output.cols), col = index % output.cols;
    if (index === destination || activate(raw) !== here) return null;
    const patch = inspectPatch(image, kernel, row * stride - pad, col * stride - pad);
    return { index, row, col, same: patch.inputs.every((value, i) => value === inputs[i]) };
  }).filter(place => place !== null) : [];
  const twin = twins.find(place => place.same) ?? twins[0];

  const sourceCells = Array.from({ length: sourceSide ** 2 }, (_, index) => {
    const row = Math.floor(index / sourceSide) - pad;
    const col = index % sourceSide - pad;
    const pixel = row * image.cols + col;
    const padding = row < 0 || row >= image.rows || col < 0 || col >= image.cols;
    const value = padding ? 0 : image.data[pixel];
    const patch = row >= r && row < r + 3 && col >= c && col < c + 3;
    const currentProduct = row === productRow && col === productCol;
    return {
      label: padding ? "Zero padding" : "Source " + address(row, col) + ", value " + value,
      value, padding, patch, product: currentProduct, showValue: patch || padding,
      selected: currentProduct, edited: !padding && edit?.pixel === pixel,
    };
  });

  const outputs = Array.from(output.data, (raw, index) => {
    const row = Math.floor(index / output.cols);
    const col = index % output.cols;
    const value = activate(raw);
    return {
      label: "Result " + address(row, col) + ", value " + value + (changed[index] ? ", changed after the edit" : "") + (twin?.index === index ? ", same score as here" : ""),
      value, showValue: true, selected: index === destination, edited: changed[index], twin: twin?.index === index,
    };
  });

  const contributions = products.filter(Boolean);
  const sumText = contributions.length
    ? contributions.slice(1).reduce((term, value) => term + (value > 0 ? " + " : " − ") + Math.abs(value), String(contributions[0]).replace("-", "−"))
    : "0";
  const editResult = edit && (changedCount
    ? changedCount + (changedCount === 1 ? " result changed" : " results changed") + "."
    : "No results changed.");
  const [adds, subtracts, orientation] = directions[rotation];
  let edgeReading = "The two sides have equal ink, so their contributions cancel.";
  if (sum === 3) edgeReading = "Three ink pixels in the " + adds + " add 1 each. None in the " + subtracts + " subtract, giving the strongest " + orientation + " match.";
  else if (sum > 0) edgeReading = "More ink in the " + adds + " gives a positive " + orientation + " edge score.";
  else if (sum < 0) edgeReading = "More ink in the " + subtracts + " gives a negative score. The light and dark sides are reversed.";

  function adjust(patch: Partial<typeof state>) {
    setBeforeEdit(null);
    set(patch);
  }

  return (
    <section className={styles.explorer} aria-label="Explore an edge filter" data-scene-ready={hydrated ? "true" : undefined}>
      <Ask reset={() => { setBeforeEdit(null); setBrushMode(false); reset(); }}>
        Slide the outlined stencil over the picture. It scores the nine pixels under it. A yellow ring marks another spot with the same score.
      </Ask>

      <div className={styles.plates} style={{ isolation: "isolate", position: "relative" }}>
        <svg data-tf-only="" aria-hidden="true" viewBox="0 0 600 340" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: -1, borderRadius: 6 }}>
          <g data-tf={292} data-values="600 340" />
        </svg>
        <div className={styles.source}>
          <h2>Picture <small className={styles.dimensions}>7 × 7 pixels</small>
            <small className={styles.mobileScore} aria-hidden="true">{live ? "Result " + activate(sum) : "Skipped patch"}</small>
          </h2>
          <PixelGrid label="Source pixels" instructions="stencil-source-help" side={sourceSide} cells={sourceCells}
            active={centre(r) * sourceSide + centre(c)} onPick={pickSource}
            onNavigate={brushMode ? undefined : centreOn} drag={drag}
            overlay={<><svg data-tf-only="" aria-hidden="true" viewBox={`0 0 ${sourceSide * 24} ${sourceSide * 24}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 2, pointerEvents: "none" }}>
              <g data-tf={291} data-values={[(c + pad) * 24, (r + pad) * 24, Number(live), rotation, product, activate(sum)].join(" ")} />
            </svg>
            <span aria-hidden="true" className={styles.frame} data-skipped={!live} style={{
              top: (r + pad) * 100 / sourceSide + "%",
              left: (c + pad) * 100 / sourceSide + "%",
              width: 300 / sourceSide + "%",
              height: 300 / sourceSide + "%",
            }} /></>}
          />
          <p id="stencil-source-help" className={styles.hint}>
            {brushMode ? "Tap a pixel or press Enter to switch it between 0 and 1."
              : "Tap a pixel, drag the outline or use arrow keys to move the stencil."}
          </p>
          <div className={styles.reading} role="status" aria-atomic="true">
            <p className={styles.patchScore}>{live
              ? <>Result <strong>{activate(sum)}</strong> at {address(Math.floor(destination / output.cols), destination % output.cols)}</>
              : <><strong>Skipped patch</strong> with a sum of {sum}. No result cell here.</>}
            </p>
            <p className={styles.hint}>{edgeReading} {live && relu === 1 && sum < 0 && "Scores below zero are shown as 0 (this is called ReLU)."}</p>
            {editResult && <p className={styles.hint}><strong>{editResult}</strong> {changedCount > 0
              ? "Corner marks show where the score changed."
              : "The edited pixel makes no difference to the result with these settings."}</p>}
          </div>
          <div className={styles.tools}>
            <button type="button" aria-pressed={brushMode} onClick={() => setBrushMode(!brushMode)}>Edit pixels</button>
          </div>
        </div>

        <div className={styles.stencil}>
          <h2>Stencil <small>3 × 3</small></h2>
          <table aria-label="Stencil products" className={styles.products}>
            <caption>Pixel × weight = product</caption>
            <tbody>
              {[0, 1, 2].map(row => <tr key={row}>{[0, 1, 2].map(col => {
                const index = row * 3 + col;
                return (
                  <td key={col}><button type="button" aria-pressed={index === product}
                    aria-label={"Patch " + address(row, col) + ", " + inputs[index] + " times " + kernel[index] + " equals " + products[index]}
                    onClick={() => set({ product: index })}>
                    <span>{inputs[index]} × {signed(kernel[index])}</span>
                    <strong>{signed(products[index])}</strong>
                  </button></td>
                );
              })}</tr>)}
            </tbody>
          </table>
          <div className={styles.total}>
            <span>Add them up</span>
            <strong>{sumText}{contributions.length > 1 ? " = " + sum : ""}</strong>
          </div>
          <p className={styles.hint}>This is the ink in the <strong>{adds}</strong> minus the ink in the <strong>{subtracts}</strong>. Ink is 1 and paper is 0. Press a box to find its pixel.</p>
        </div>

        <div className={styles.output} style={{ "--output-scale": output.cols / sourceSide } as CSSProperties}>
          <h2>Scores <small>{output.rows} × {output.cols}</small></h2>
          <PixelGrid label="Result pixels" instructions="stencil-output-help" side={output.cols} cells={outputs}
            active={Math.max(destination, 0)}
            onPick={(row, col) => set({ r: row * stride - pad, c: col * stride - pad })}
          />
          <p id="stencil-output-help" className={styles.hint}>Press a score to see the pixels it came from.</p>
        </div>
      </div>
      <p className={styles.compare} role="status">{twin
        ? <>The yellow ring is at {address(twin.row, twin.col)}, which also scores {here}. {twin.same
          ? "The nine pixels there are the same, and the stencil never changes, so the score has to match."
          : "The pixels there are arranged differently, but they add up to the same score."}</>
        : here ? "No other spot has this score, so there is no yellow ring." : "This spot scores 0. Slide the stencil onto a dark stroke to find two spots with the same score."}</p>

      <details className={styles.settings}>
        <summary>Change how the stencil moves and scores</summary>
        <div className={styles.options}>
          <label>Stride <select value={stride} onChange={event => adjust({ stride: Number(event.target.value) })}>
            <option value="1">1 pixel at a time</option>
            <option value="2">2 pixels at a time</option>
          </select></label>
          <label>Border <select value={pad} onChange={event => adjust({ pad: Number(event.target.value) })}>
            <option value="0">Image only</option>
            <option value="1">One layer of zeros</option>
          </select></label>
          <label>Result <select value={relu} onChange={event => adjust({ relu: Number(event.target.value) })}>
            <option value="1">Show scores below zero as 0 (ReLU)</option>
            <option value="0">Show scores below zero</option>
          </select></label>
          <button type="button" onClick={() => adjust({ rotation: (rotation + 1) % 4 })}>Rotate stencil 90°</button>
        </div>
        <p>Stride is how far the stencil moves between scores. A border of zeros lets it hang over the edge. Turning it changes which edges it looks for.</p>
      </details>
    </section>
  );
}
