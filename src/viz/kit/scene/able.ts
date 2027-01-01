/** Whether this browser can draw the scenes. Once one has failed, every lesson shows its Notebook picture. */
let able: boolean | undefined;
export function isAble(): boolean {
  return able ??= typeof WebAssembly === "object" && typeof WebGL2RenderingContext === "function";
}
export function fail() {
  able = false;
  window.dispatchEvent(new Event("tidefall"));
}
