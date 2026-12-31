import type { ArrayRequest, ArrayReply } from "./arrays";
import type { Reply } from "./model";
import type { ThreadReply, ThreadRequest } from "./threads";

/** `desk` names the Python file that runs the program: public/bench/<desk>.py. */
export type CardRequest = { desk: "cards"; code: string; numbers: number[]; closed: boolean; keep: number };
export type DepotRequest = { desk: "depot"; code: string; numbers: number[] };
export type DepotReply = { shelves?: number[]; error?: { line: number; text: string } };
export type Request = CardRequest | ThreadRequest | ArrayRequest | DepotRequest;
export type ReplyTo<R extends Request> = R extends CardRequest ? Reply : R extends ArrayRequest ? ArrayReply : R extends DepotRequest ? DepotReply : ThreadReply;

/** A program that runs longer than this is stopped. */
export const PATIENCE = 10_000;
export class Stopped extends Error {}

/** One Python, in a worker. Stopping a program ends the worker; the next run starts a new one. */
export class Python {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private waiting = new Map<number, { resolve: (r: never) => void; reject: (e: Error) => void }>();
  private next = 1;

  start(): Promise<void> {
    if (this.ready) return this.ready;
    const worker = (this.worker = new Worker("/bench/python-worker.mjs", { type: "module" }));
    this.ready = new Promise((resolve, reject) => {
      const fail = (why: string) => {
        reject(new Error(why));
        if (this.worker === worker) this.stop();
      };
      worker.onmessage = ({ data }) => {
        if (data.ready) resolve();
        else if (data.failed) fail(data.failed);
        else {
          this.waiting.get(data.id)?.resolve(data.reply as never);
          this.waiting.delete(data.id);
        }
      };
      worker.onerror = (event) => fail(event.message || "Python could not start");
    });
    return this.ready;
  }

  async run<R extends Request>(request: R): Promise<ReplyTo<R>> {
    await this.start();
    const id = this.next++;
    return new Promise<ReplyTo<R>>((resolve, reject) => {
      const timer = setTimeout(() => this.stop(), PATIENCE);
      const done = <T,>(then: (value: T) => void) => (value: T) => {
        clearTimeout(timer);
        then(value);
      };
      this.waiting.set(id, { resolve: done(resolve), reject: done(reject) });
      this.worker!.postMessage({ id, request });
    });
  }

  stop() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
    const waiting = [...this.waiting.values()];
    this.waiting.clear();
    for (const { reject } of waiting) reject(new Stopped());
  }
}
