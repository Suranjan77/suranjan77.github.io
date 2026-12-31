/**
 * The depot's world runs in Blood (blood/depot, built to public/depot/depot.wasm). A whole day is worked out at
 * once, so the page can play it, pause it and go back.
 */
export const DAY = 9600;
export const PER_MINUTE = 20;
export const NEVER = 0xffffffff;
export const MOST_SHELVES = 1000;
export const SIZES = [100, 1000, 10_000, 100_000] as const;
const SEED = 7;
const FIELDS = 6;

export type Method = "row" | "order" | "ten" | "thousand" | "rule";
export type DayKind = "collections" | "couriers";
export const PLAN: Record<DayKind, { visitors: number; fresh: number }> = {
  collections: { visitors: 72, fresh: 12 },
  couriers: { visitors: 40, fresh: 0 },
};

export type Visit = {
  kind: "collect" | "deliver" | "courier";
  arrives: number; starts: number; ends: number;
  /** The parcel collected or brought; for a courier, the first number of the round. */
  first: number; last: number;
};
export type Day = {
  method: Method; numbers: Uint32Array; stock: number; visits: Visit[];
  /** The parcel in the clerk's hands at each step, plus one. 0 is an idle step. */
  looks: Uint32Array;
  /** Each parcel's shelf, when the depot has shelves. */
  shelfOf: Uint32Array | null; shelves: number;
};

type Exports = {
  memory: WebAssembly.Memory; __wasm_call_ctors?: () => void;
  blood_alloc(bytes: number, align: number): number; blood_free(at: number, bytes: number): void;
  depot_numbers(seed: number, out: number, n: number): void;
  depot_requests(seed: number, all: number, n: number, stock: number, couriers: number, out: number, m: number): void;
  depot_last_digits(all: number, n: number, shelves: number, out: number, m: number): void;
  depot_run(all: number, n: number, stock: number, method: number, shelfOf: number, s: number, shelves: number,
    visits: number, v: number, looks: number, l: number): void;
};
export type World = ReturnType<typeof worldOf>;

export function worldOf(wasm: Exports) {
  wasm.__wasm_call_ctors?.();
  /** Lends the program blocks of whole numbers, and takes them back afterwards. */
  function lend<T>(sizes: number[], work: (at: number[], read: (i: number) => Uint32Array) => T): T {
    const at = sizes.map((n) => {
      const p = wasm.blood_alloc(Math.max(4, n * 4), 16) >>> 0;
      if (!p) throw new Error("The depot is out of memory");
      return p;
    });
    try {
      return work(at, (i) => new Uint32Array(wasm.memory.buffer, at[i], sizes[i]));
    } finally {
      at.forEach((p, i) => wasm.blood_free(p, Math.max(4, sizes[i] * 4)));
    }
  }
  function numbers(count: number): Uint32Array {
    return lend([count], ([out], read) => { wasm.depot_numbers(SEED, out, count); return read(0).slice(); });
  }
  /** `rule` gives the shelf of each parcel, for a depot that is stored by somebody's own rule. */
  function day(kind: DayKind, stock: number, method: Method, rule?: ArrayLike<number>): Day {
    const { visitors, fresh } = PLAN[kind], count = stock + fresh;
    const shelves = method === "ten" ? 10 : method === "thousand" ? 1000 : method === "rule" ? highest(rule!) + 1 : 1;
    const shelved = method !== "row" && method !== "order";
    return lend([count, visitors * FIELDS, DAY, count], ([all, visits, looks, shelfOf], read) => {
      wasm.depot_numbers(SEED, all, count);
      wasm.depot_requests(SEED, all, count, stock, kind === "couriers" ? 1 : 0, visits, visitors * FIELDS);
      if (method === "rule") read(3).set(rule!);
      else wasm.depot_last_digits(all, count, shelves, shelfOf, count);
      wasm.depot_run(all, count, stock, shelved ? 2 : method === "order" ? 1 : 0, shelfOf, count, shelves,
        visits, visitors * FIELDS, looks, DAY);
      const rows = read(1);
      return {
        method, stock, shelves, numbers: read(0).slice(), looks: read(2).slice(),
        shelfOf: shelved ? read(3).slice() : null,
        visits: Array.from({ length: visitors }, (_, i) => {
          const [what, arrives, starts, ends, first, last] = rows.subarray(i * FIELDS, (i + 1) * FIELDS);
          return { kind: (["collect", "deliver", "courier"] as const)[what], arrives, starts, ends, first, last };
        }),
      };
    });
  }
  return { numbers, day };
}
function highest(list: ArrayLike<number>) {
  let most = 0;
  for (let i = 0; i < list.length; i++) if (list[i] > most) most = list[i];
  return most;
}

let loading: Promise<World> | null = null;
export function loadWorld(): Promise<World> {
  loading ??= fetch("/depot/depot.wasm")
    .then((reply) => { if (!reply.ok) throw new Error(`depot.wasm: ${reply.status}`); return reply.arrayBuffer(); })
    .then((bytes) => WebAssembly.instantiate(bytes))
    .then(({ instance }) => worldOf(instance.exports as Exports))
    .catch((error) => { loading = null; throw error; });
  return loading;
}

// ── Reading a day ─────────────────────────────────────────────────────────
/** Who has come and is not being helped yet, at step `t`. */
export const waiting = (day: Day, t: number) => day.visits.filter((v) => v.arrives <= t && v.starts > t);
export const helped = (day: Day, t: number) => day.visits.filter((v) => v.ends <= t).length;
export const inHand = (day: Day, t: number) => day.visits.find((v) => v.starts <= t && v.ends > t);

/** The steps a visit of this kind took, on average. Null when none was finished. */
export function stepsEach(day: Day, kind: Visit["kind"]): number | null {
  const done = day.visits.filter((v) => v.kind === kind && v.ends !== NEVER);
  return done.length ? done.reduce((sum, v) => sum + v.ends - v.starts, 0) / done.length : null;
}
export function clock(t: number): string {
  const minutes = 9 * 60 + Math.floor(t / PER_MINUTE);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}
