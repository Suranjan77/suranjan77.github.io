"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import CopyButton from "@/components/cosmos/CopyButton";
import { cancelPendingUrl, replaceUrl, useHydrated } from "@/viz/kit/urlStore";
import { Diagram, fmt } from "./Diagram";
import { examples, projection, readExperiment, writeExperiment, type Experiment } from "./experiment";
import { polar, queryAtAngle, rankByDot, rankBySimilarity } from "./model";
import "./explorer.css";

type Change = (patch: Partial<Experiment>) => void;

function Slider({label,value,min,max,unit="",onChange}: {
  label:string; value:number; min:number; max:number; unit?:string; onChange:(value:number)=>void;
}) {
  const display = unit ? value + unit : fmt(value);
  return <label className="vector-control">
    <span>{label}</span>
    <input type="range" min={min} max={max} step={unit?1:.05} value={value}
      aria-label={label} aria-valuetext={display} onChange={event=>onChange(event.currentTarget.valueAsNumber)} />
    <span>{display}</span>
  </label>;
}

function Working({state,change,pinned}: {state:Experiment;change:Change;pinned:Experiment|null}) {
  const {shadow,dot,cosine} = projection(state);
  const reason = !state.length ? "The zero vector has no direction. Its dot product is zero, but cosine is undefined."
    : state.angle === 90 ? "At a right angle the shadow vanishes, whatever the lengths."
    : shadow < 0 ? "The shadow falls opposite b, so the dot product is negative."
    : "The shadow points along b, so the dot product is positive.";
  return <div className="vector-working">
    <h2>How much of <i>a</i> points along <i>b</i>?</h2>
    <p>{reason}</p>
    <div className="vector-formula">
      <span><small>Signed shadow</small><b>{fmt(shadow)}</b></span>
      <span>×</span><span><small>Length of b</small><b>{fmt(state.base)}</b></span>
      <span>≈</span><span><small>Dot product</small><b>{fmt(dot)}</b></span>
    </div>
    {pinned && <div className="vector-baseline">
      <span>Copy</span> {fmt(projection(pinned).shadow)} × {fmt(pinned.base)} ≈ {fmt(projection(pinned).dot)}
      {state.base !== pinned.base && pinned.length === state.length && pinned.angle === state.angle &&
        <small>Only the length of b changed. The signed shadow stays fixed.</small>}
    </div>}
    <div className="vector-controls">
      <Slider label={state.length ? "Angle θ" : "Direction setting"} value={state.angle} min={0} max={180} unit="°" onChange={angle=>change({angle})} />
      <Slider label="Length of a" value={state.length} min={0} max={2.5} onChange={length=>change({length})} />
      <Slider label="Length of b" value={state.base} min={.5} max={2.5} onChange={base=>change({base})} />
    </div>
    <span className="sr-only" role="status">Signed projection {fmt(shadow)}, dot product {fmt(dot)}, cosine {fmt(cosine)}.</span>
    <div className="vector-cos">
      <span>Cosine similarity</span><strong>{fmt(cosine)}</strong>
    </div>
    <p>{!state.length ? "Give a some length to compare directions."
      : pinned ? "The dashed lines mark your copy. Compare the two scores below or swap the arrows."
      : "Pin a copy, then change one length. The cosine stays fixed for nonzero vectors at the same angle."}</p>
  </div>;
}

function Comparison({state,change}: {state:Experiment;change:Change}) {
  const query = queryAtAngle(state.angle);
  const reach = rankByDot(query), direction = rankBySimilarity(query);
  const best = reach[0], closest = direction[0];
  return <div className="vector-working">
    <h2>Which word matches the query?</h2>
    <p aria-live="polite">{best.word===closest.word ?
      <>Both scores favour <strong>{best.word}</strong>. Try 100° to separate them.</> :
      <><strong>{best.word}</strong> has the larger projection, but <strong>{closest.word}</strong> is closer in direction.</>}</p>
    <Slider label="Query angle" value={state.angle} min={0} max={180} unit="°" onChange={angle=>change({angle})} />
    <div className="vector-ranks">
      {[reach,direction].map((list,i)=><section key={i}>
        <h3>{i ? "Cosine" : "Dot product"}</h3>
        <ol>{list.map(item=><li key={item.word}><span>{item.word}</span><span>{(i?item.cosine:item.dot).toFixed(i?4:3).replace("-","−")}</span></li>)}</ol>
      </section>)}
    </div>
  </div>;
}

export default function Explorer() {
  const hydrated = useHydrated();
  const [local, setLocal] = useState<{ state: Experiment; pinned: Experiment | null } | null>(null);
  const initial = useMemo(() => {
    const searchStr = hydrated ? window.location.search : "";
    const saved = new URLSearchParams(searchStr).get("compare");
    return {
      state: readExperiment(searchStr),
      pinned: saved ? readExperiment(saved) : null,
    };
  }, [hydrated]);
  const { state, pinned } = local ?? initial;
  const latest = useRef<{ state: Experiment; pinned: Experiment | null } | null>(null);
  const other = useRef<Experiment | null>(null);

  useEffect(() => {
    const restore = () => {
      cancelPendingUrl();
      const saved = new URLSearchParams(window.location.search).get("compare");
      const next = {
        state: readExperiment(window.location.search),
        pinned: saved ? readExperiment(saved) : null,
      };
      latest.current = next;
      setLocal(next);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  const search = state.mode==="search";
  const pair = projection(state);
  function change(patch: Partial<Experiment>, reference?: Experiment | null) {
    const current = latest.current ?? { state, pinned };
    const ref = reference === undefined ? current.pinned : reference;
    const cur = current.state;
    const next = {...cur,...patch};
    if (ref === current.pinned && next.mode === cur.mode && next.angle === cur.angle && next.length === cur.length && next.base === cur.base) return;
    latest.current = { state: next, pinned: ref };
    setLocal(latest.current);
    replaceUrl((url) => {
      url.searchParams.delete("step");
      url.search = writeExperiment(next, url.search);
      if (ref) url.searchParams.set("compare", writeExperiment(ref, ""));
      else url.searchParams.delete("compare");
    });
  }
  function switchView() {
    const cur = (latest.current ?? { state, pinned }).state;
    const next = other.current ?? examples[cur.mode === "search" ? 0 : 5];
    other.current = cur;
    change(next);
  }
  return <div data-scene-ready={hydrated ? "true" : undefined}>
    <div className="vector-toolbar">
      <div role="group" aria-label="View">
        <button aria-pressed={!search} onClick={()=>{if(search) switchView();}}>Projection</button>
        <button aria-pressed={search} onClick={()=>{if(!search) switchView();}}>Word search</button>
      </div>
      <div>
        {!search && <button aria-pressed={!!pinned} onClick={()=>change({},pinned?null:state)}>{pinned?"Unpin":"Pin copy"}</button>}
        <button onClick={()=>change(examples[search?5:0], search ? pinned : null)}>↺ Reset</button>
      </div>
    </div>
    <div className="vector-spread">
      <figure>
        <div className="vector-invite"><span aria-hidden="true" />{search?"Drag the coral ring to turn the query":"Drag the ring to turn or stretch a"}</div>
        <Diagram state={state} change={change} pinned={pinned} />
        <figcaption>{search ? "Ten hand-placed word vectors. The query has length 1.5." :
          <><span className="vector-red">Signed shadow</span> = {state.length ? <>‖a‖ cos θ ≈ <b>{fmt(pair.shadow)}</b></> : "0"}</>}</figcaption>
      </figure>
      {search ? <Comparison state={state} change={change} /> : <Working state={state} change={change} pinned={pinned} />}
    </div>
    {!search && pinned && <div className="vector-pinned">
      <strong>Dashed copy</strong>
      <span>Shadow {fmt(projection(pinned).shadow)}</span>
      <span>Dot product {fmt(projection(pinned).dot)}</span>
      <span>Cosine {fmt(projection(pinned).cosine)}</span>
      <button onClick={()=>change(pinned,state)}>Swap with copy ⇄</button>
    </div>}
    <div className="vector-presets" role="group" aria-label="Examples">
      <strong>Try</strong>
      {search ? <>
        <button onClick={()=>change({angle:120})}>Same winner · 120°</button>
        <button onClick={()=>change({angle:100})}>Different winners · 100°</button>
      </> : <>
        <button onClick={()=>change({angle:0,length:state.length||1.8})}>Aligned</button>
        <button onClick={()=>change({angle:90,length:state.length||1.8})}>Right angle</button>
        <button onClick={()=>change({angle:130,length:state.length||1.8})}>Negative</button>
        <button onClick={()=>change({length:state.length===1?2:1})}>{state.length===1?"Double a":"Unit length a"}</button>
      </>}
    </div>
    <details className="vector-reference">
      <summary>{search ? "Compare the leading scores" : "Check the calculation by components"}</summary>
      <div className="vector-columns">
        {search ? <ScoreDetails angle={state.angle} /> : <>
          <p>Along the horizontal axis, the signed shadow is the first component of <i>a</i>. The vertical component contributes nothing because <i>b</i> points right.</p>
          <div>
            <p><i>a</i> ≈ ({fmt(pair.shadow)}, {fmt(polar(state.angle,state.length)[1])}) &nbsp; <i>b</i> = ({fmt(state.base)}, 0)</p>
            <p><i>a</i> · <i>b</i> ≈ ({fmt(pair.shadow)} × {fmt(state.base)}) + ({fmt(polar(state.angle,state.length)[1])} × 0) ≈ <strong>{fmt(pair.dot)}</strong></p>
            <p className="vector-note">Values are rounded after computing with full precision.</p>
          </div>
        </>}
      </div>
    </details>
    <details className="vector-reference site-chrome">
      <summary>Embed this view</summary>
      <div className="vector-columns">
        <p>Include the current settings and any pinned comparison in a page of your own.</p>
        <CopyButton
          label="Copy embed code"
          getText={() => {
            const embed = new URL(window.location.href);
            embed.search = writeExperiment(state, "?embed=1");
            if (pinned) embed.searchParams.set("compare", writeExperiment(pinned, ""));
            embed.hash = "";
            return `<iframe src="${embed.href.replaceAll("&", "&amp;")}" title="Vectors and the dot product" width="100%" height="780" style="border:0" loading="lazy"></iframe>`;
          }}
        />
      </div>
    </details>
  </div>;
}

function ScoreDetails({angle}: {angle:number}) {
  const q = queryAtAngle(angle);
  const ranked = rankByDot(q);
  const nearest = rankBySimilarity(q)[0];
  const second = nearest.word === ranked[0].word ? ranked[1] : nearest;
  return <>
    <p>The query is approximately ({fmt(q[0])}, {fmt(q[1])}). Its length is 1.5. For each word, divide the dot product by both lengths to compare directions alone.</p>
    <div>{[ranked[0],second].map(({word,vector,dot,cosine})=>
      <p key={word}><strong>{word}</strong> = ({fmt(vector[0])}, {fmt(vector[1])})<br />
        Cosine ≈ {dot.toFixed(4)} / (1.5 × {Math.hypot(...vector).toFixed(4)}) ≈ {cosine.toFixed(4)}
      </p>)}</div>
  </>;
}
