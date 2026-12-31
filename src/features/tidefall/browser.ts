// DOM, clock and Canvas bindings for blood/tidefall. No game loop runs on lesson pages.
import { stage } from "./stage";

const palette = ["#123c3b", "#fffde9", "#ea9131", "#714421"];

export async function mount(signal: AbortSignal) {
  if (signal.aborted) return;
  const scene = document.querySelector<HTMLElement>(".tf-scene");
  const canvas = scene?.querySelector("canvas");
  const ctx = canvas?.getContext("2d");
  const links = scene?.querySelectorAll("a");
  const motion = document.querySelector<HTMLButtonElement>(".tf-motion");
  const lesson = document.querySelector(".interactive-lesson");
  if (!scene && !lesson) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const display = stage();
  const bytes = await (await fetch("/tidefall/tidefall.wasm?v=4", { signal })).arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, { env: {
    emit: display.emit,
    line(x: number, y: number, endX: number, endY: number, width: number, ink: number, opacity: number) {
      if (!ctx) return;
      ctx.beginPath();
      ctx.lineWidth = width;
      ctx.strokeStyle = palette[ink];
      ctx.globalAlpha = opacity;
      ctx.moveTo(x, y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    },
    oval(x: number, y: number, rx: number, ry: number, angle: number, ink: number, opacity: number) {
      if (!ctx) return;
      ctx.beginPath();
      ctx.fillStyle = palette[ink];
      ctx.globalAlpha = opacity;
      ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
      ctx.fill();
    },
    camera(x: number, y: number) {
      if (scene) scene.style.translate = `${x}px ${y}px`;
    },
    anchor(index: number, x: number, y: number) {
      const link = links?.[index];
      if (link) {
        link.style.left = x + "px";
        link.style.top = y + "px";
      }
    },
  } });
  if (signal.aborted) return;
  const { __wasm_call_ctors: init, frame } = instance.exports;
  if (typeof init === "function") init();
  if (typeof frame !== "function") throw new Error("Unknown Tidefall module");
  if (lesson) display.attach(lesson, instance.exports, reduce, signal);

  if (!scene || !canvas || !ctx || !motion) return;
  let width = 0, height = 0, dx = 0, dy = 0, id = 0, time = 2.2;
  let last = performance.now();
  let playing = !reduce.matches;
  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    frame(time, width, height, width < height, dx, dy);
  };
  const resize = () => {
    width = scene.clientWidth;
    height = scene.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);
    ctx.lineCap = "round";
    draw();
    scene.dataset.ready = "";
  };
  function tick(now: number) {
    time += Math.min(now - last, 100) / 1000;
    last = now;
    draw();
    if (time >= 10.8) setPlaying(false);
    else id = requestAnimationFrame(tick);
  }
  const setPlaying = (on: boolean) => {
    cancelAnimationFrame(id);
    playing = on;
    motion.hidden = reduce.matches;
    motion.setAttribute("aria-label", on ? "Pause map animation" : "Play map animation");
    motion.toggleAttribute("data-playing", on);
    if (on) {
      if (time >= 10.8) time = 0;
      last = performance.now();
      id = requestAnimationFrame(tick);
    }
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(scene);
  setPlaying(playing);
  motion.addEventListener("click", () => setPlaying(!playing), { signal });
  reduce.addEventListener("change", () => {
    dx = dy = 0;
    setPlaying(!reduce.matches);
    draw();
  }, { signal });
  scene.addEventListener("pointermove", event => {
    if (reduce.matches || !playing || event.pointerType !== "mouse") return;
    const bounds = scene.getBoundingClientRect();
    dx = 2 * (event.clientX - bounds.left) / width - 1;
    dy = 2 * (event.clientY - bounds.top) / height - 1;
  }, { signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(id);
    observer.disconnect();
    motion.hidden = true;
    delete scene.dataset.ready;
    scene.style.removeProperty("translate");
    ctx.clearRect(0, 0, width, height);
  });
}
