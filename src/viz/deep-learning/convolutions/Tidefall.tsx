"use client";

import { useState } from "react";
import { Handle, Lesson, More, Says, useNarrow } from "@/viz/kit/Lesson";
import { useGame } from "@/viz/kit/scene/Game";
import { Scene } from "@/viz/kit/scene/Scene";
import { togglePixel } from "./stencil";
import { machine, rounds, type State } from "./tide";

const tips = [
  { title: "One window", prompt: "Tap a sign on the stencil. Count a dark stone as 1 and a pale tile as 0.", observe: "Each stone sends one bead to the side marked by its sign. The middle line sends none." },
  { title: "The other stroke", prompt: "Slide the centre onto the gold ring above.", observe: "The same nine tiles put the same three beads on the gong. Only the print address changes." },
  { title: "Long steps", prompt: "Stride is two. Move the stencil one tile to the right.", observe: "The gong can weigh any patch. Only every second position gets a print." },
  { title: "Over the edge", prompt: "Slide along the blue border.", observe: "The extra tiles are zeros. A window there adds nothing, whatever its sign." },
  { title: "Turn round", prompt: "Look at the three stones under minus signs.", observe: "The gong swings to −3. ReLU prints 0 for every negative score." },
];
const sign = (n: number) => n > 0 ? "+" + n : String(n).replace("-", "−");
const clamp = (n: number, pad: number) => Math.max(-pad, Math.min(4 + pad, Math.round(n)));

export default function Tidefall({ state, set, reset }: { state: State; set: (patch: Partial<State>) => void; reset: () => void }) {
  const small = useNarrow(), m = machine(state);
  const { r, c, product, pad, stride, rotation, relu, brush } = state;
  const [struck, strike] = useState(false), [edit, editing] = useState(false);
  const game = useGame("convolutions", replay => rounds(replay).map(({ start, target, win }, i) => ({
    name: ["Strike", "Reverse", "One blow"][i],
    start: () => { strike(false); editing(false); set(start); },
    goal: [`Slide the stencil to strike the gong at ${sign(target)}. Catch stones under plus signs.`,
      `Strike ${sign(target)} on the gong while the press prints zero. Try turning the stencil.`,
      `One blow to hit ${sign(target)}. Count the dark stones under each sign before you strike.`][i],
    won: win(state, struck),
    lost: i === 2 && struck && !win(state, true) && `You struck ${sign(m.sum)}. You needed ${Math.abs(target - m.sum)} more on the ${target > m.sum ? "plus" : "minus"} side.`,
    why: `${m.products.filter(x => x > 0).length} plus beads minus ${m.products.filter(x => x < 0).length} minus beads gives ${sign(m.sum)}.` + (m.sum < 0 ? " ReLU prints zero." : " The same pattern works anywhere."),
  })));
  const free = game.at === null, hidden = game.at === 2 && !struck;
  const frozen = !free && (struck || game.won);
  const move = (y: number, x: number) => { if (!frozen) set({ r: clamp(y, pad), c: clamp(x, pad) }); };
  const site = m.sites.find(s => s.here);
  const printed = site ? `Print ${m.score} at row ${site.row + 1}, column ${site.col + 1}` : "Skipped, no print";
  const reading = hidden ? "Gong held" : `Gong ${sign(m.sum)}. ${printed}`;
  const rotate = () => set({ rotation: (rotation + 1) % 4 });
  const label = (i: number) => `${m.inputs[i]} × ${sign(m.kernel[i])} = ${sign(m.products[i])}`;
  return <Lesson game={game} tips={tips} reset={() => { editing(false); reset(); }}
    ask={m.twin ? "Drag the centre to the gold ring. Each dark stone pulls the gong one notch towards its sign. Can you repeat the strike?" : "Drag the centre over a dark stroke. Each dark stone pulls the gong one notch towards its sign."}
    working={hidden ? <p>Count the ink under plus signs and subtract the ink under minus signs. The centre line has weight zero. Strike to see all nine products.</p> : <>
      <p>Each window multiplies its tile by its weight. Ink is 1, bare stone is 0. The stencil keeps its orientation as it slides. This is cross-correlation, often called convolution in a network.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", maxWidth: 440 }}>
        {m.products.map((_, i) => <button key={i} aria-pressed={product === i} onClick={() => set({ product: i })}>{label(i)}</button>)}
      </div>
      <p>The nine products sum to {m.sum}. {relu ? "ReLU keeps positive sums and replaces negative sums with zero." : "The sign stays in the print."} {printed}.</p>
      <p>One print every {stride} tiles gives floor((7 + 2 × {pad} − 3) / {stride}) + 1 = {m.width} per side. Choose a print to return to its tiles.</p>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${m.width}, minmax(44px, 1fr))`, maxWidth: 490, overflowX: "auto" }}>
        {m.sites.map((s, i) => <button key={i} aria-pressed={s.here} disabled={!free} aria-label={`Print ${s.row+1}, ${s.col+1}, value ${s.value}`} onClick={() => move(s.r, s.c)}>{s.value}</button>)}
      </div>
    </>}>
    <Scene lesson="convolutions" size={small ? [360, 652] : [1000, 500]} onRest={game.rest}
      input={m.input(small, hidden, game.won, free ? 9 : rounds(game.replay)[game.at!].target)}
      label={`Stencil at row ${r + 1}, column ${c + 1}. ${reading}`}>
      {([centre, ...marks], moving) => {
        const u = centre.v, hub = marks[10], origin = marks[11];
        return <>
          <g textAnchor="middle" className="is-strong ls-halo">
            {[-3,-2,-1,0,1,2,3].map(n => <text key={n} x={hub.x + .74*hub.v*Math.sin(.42*n)} y={hub.y - .74*hub.v*Math.cos(.42*n) + 6}>{sign(n)}</text>)}
            <text x={hub.x} y={hub.y + .36*hub.v}>{hidden ? "Held" : moving ? "Weighing" : "Sum " + sign(m.sum)}</text>
            <text x={hub.x} y={hub.y + .64*hub.v}>{hidden ? "One strike" : moving ? "" : site ? "Print " + m.score : "Skipped"}</text>
          </g>
          {!frozen && Array.from(m.image.data, (v, i) => {
            const y = Math.floor(i/7), x = i%7;
            return <rect key={i} x={origin.x + (x-.5)*u} y={origin.y + (y-.5)*u} width={u} height={u} fill="transparent" style={{ cursor: "pointer" }}
              onClick={() => edit ? set({ brush: togglePixel(brush,i) }) : move(y-1,x-1)} />;
          })}
          {marks.slice(0,9).map((p,i) => <text key={i} x={p.x} y={p.y+6} className="ls-halo is-strong" style={{ fontSize: small ? 17 : 22, pointerEvents: "none" }}
            textAnchor="middle">{["−","0","+"][m.kernel[i]+1]}</text>)}
          {!edit && !frozen && marks.slice(0,9).map((p,i) => i !== 4 && <rect key={i} x={p.x-u/2} y={p.y-u/2} width={u} height={u} fill="transparent" style={{cursor:"pointer"}} onClick={() => set({product:i})} />)}
          {!edit && !frozen && <Handle x={centre.x} y={centre.y} label="Slide stencil" text={`Row ${r+1}, column ${c+1}. ${reading}`} now={c} min={-1} max={5}
            onDrag={p => move((p.y-origin.y)/u-1,(p.x-origin.x)/u-1)} onStep={(dx,dy) => move(r-dy,c+dx)} onPress={() => set({ product: 4 })}>
            <circle r={u*.45} fill="none" stroke="#fff6de" strokeWidth="2" />
          </Handle>}
        </>;
      }}
    </Scene>
    <div className="ls-below"><div className="nb-row">
        {(game.won || game.lost) && <button onClick={game.leave}>Look around</button>}
      {hidden && <button onClick={() => strike(true)}>Strike gong</button>}
      <button disabled={frozen} onClick={rotate}>Turn 90°</button>
      {free && <button aria-pressed={edit} onClick={() => editing(!edit)}>{edit ? "Slide again" : "Edit tiles"}</button>}
      </div><Says>{edit ? "Tap any tile to add or remove ink." : hidden ? "Plus pulls right. Minus pulls left." : <>{label(product)}. <strong>{reading}.</strong> {m.live && relu && m.sum < 0 ? "ReLU cuts negative sums to zero." : m.twin ? m.twin.same ? "The gold ring marks identical tiles." : "Same print at the ring, different tiles." : !site ? "Stride misses this position." : ""}</>}</Says>
    </div>
    <More>
      {free && <>
        <button aria-pressed={!!pad} onClick={() => set({ pad: 1-pad })}>Border of zeros</button>
        <button aria-pressed={stride === 2} onClick={() => set({ stride: 3-stride })}>Stride two</button>
        <button aria-pressed={!!relu} onClick={() => set({ relu: 1-relu })}>Clip negatives (ReLU)</button>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(44px,1fr))", overflow: "auto" }}>
          {Array.from(m.image.data, (v,i) => <button key={i} aria-label={`Change tile ${Math.floor(i/7)+1}, ${i%7+1}`} aria-pressed={!!v} onClick={() => set({ brush: togglePixel(brush,i) })}>{v}</button>)}
        </div>
      </>}
      <div className="nb-row">{["Left","Right","Up","Down"].map((name,i) => <button key={name} disabled={frozen} onClick={() => move(r+[0,0,-1,1][i],c+[-1,1,0,0][i])}>{name}</button>)}</div>
    </More>
  </Lesson>;
}
