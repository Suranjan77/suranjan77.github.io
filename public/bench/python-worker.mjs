// Runs a student's Python away from the page, so that a program that never ends cannot freeze it.
// The page stops a program by ending this worker and starting a new one.
import { loadPyodide } from "./python/314.0.8/pyodide.mjs";

/** Each kind of bench has its own Python file, in its own namespace, with a function `run`. */
const DESKS = ["cards", "threads", "arrays", "depot"];

const ready = (async () => {
  const [python, ...files] = await Promise.all([
    loadPyodide({ indexURL: new URL("./python/314.0.8/", import.meta.url).href }),
    ...DESKS.map((name) => fetch(new URL(`./${name}.py`, import.meta.url)).then((reply) => {
      if (!reply.ok) throw new Error(`${name}.py: ${reply.status}`);
      return reply.text();
    })),
  ]);
  return Object.fromEntries(DESKS.map((name, i) => {
    const space = python.toPy({ __name__: name });
    python.runPython(files[i], { globals: space });
    return [name, space.get("run")];
  }));
})();

ready.then(
  () => self.postMessage({ ready: true }),
  (error) => self.postMessage({ failed: String(error) }),
);

self.onmessage = async ({ data }) => {
  const run = (await ready)[data.request.desk];
  self.postMessage({ id: data.id, reply: JSON.parse(run(JSON.stringify(data.request))) });
};
