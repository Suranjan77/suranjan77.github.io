"use client";

import { useCallback, useEffect, useState } from "react";
import { Python, Stopped, type ReplyTo, type Request } from "./python";

let shared: Python | null = null;
export type PythonState = "off" | "loading" | "ready" | "running" | "failed";

/** One Python for the whole page. It is fetched when a part that runs code is opened. */
export function usePython() {
  const [state, setState] = useState<PythonState>("off");
  const start = useCallback(async () => {
    shared ??= new Python();
    setState("loading");
    try {
      await shared.start();
      setState("ready");
    } catch {
      setState("failed");
    }
  }, []);
  useEffect(() => { void start(); }, [start]);

  /** Null means the program was stopped. */
  const run = useCallback(async <R extends Request>(...asks: R[]): Promise<ReplyTo<R>[] | null> => {
    shared ??= new Python();
    setState("running");
    try {
      const replies: ReplyTo<R>[] = [];
      for (const ask of asks) replies.push(await shared.run(ask));
      setState("ready");
      return replies;
    } catch (error) {
      if (!(error instanceof Stopped)) {
        setState("failed");
        throw error;
      }
      void start();
      return null;
    }
  }, [start]);
  const stop = useCallback(() => shared?.stop(), []);
  return { state, run, stop, start };
}
