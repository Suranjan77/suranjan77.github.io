import { stage } from "./stage";

export async function mount(signal: AbortSignal) {
  if(signal.aborted)return;
  const scene=document.querySelector<HTMLElement>(".tf-scene");
  const reveal = async (land:HTMLElement) => {
    try { await (await import("./title")).title(land,signal); }
    catch { if(!signal.aborted)land.dataset.static=""; }
  };
  if(scene && !new URLSearchParams(location.search).has("at")) {
    await reveal(scene);
  }
  const lesson=document.querySelector(".interactive-lesson");
  if(!lesson||signal.aborted||/\/llms\/self-attention\/?$/.test(location.pathname))return;
  const display=stage();
  const bytes=await (await fetch("/tidefall/tidefall.wasm?v=6",{signal})).arrayBuffer();
  const noop=()=>{};
  const {instance}=await WebAssembly.instantiate(bytes,{env:{emit:display.emit,oval:noop,camera:noop,anchor:noop}});
  if(signal.aborted)return;
  const init=instance.exports.__wasm_call_ctors;
  if(typeof init==="function")init();
  display.attach(lesson,instance.exports,matchMedia("(prefers-reduced-motion: reduce)"),signal);
}
