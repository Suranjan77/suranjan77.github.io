"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cancelPendingUrl, replaceUrl, useHydrated } from "./urlStore";

/** Free text belongs in the fragment, so it can be shared without being sent to the static host. */
function parameters(storage: "query" | "fragment") {
  const params = new URLSearchParams(location.search);
  if (storage === "fragment") {
    new URLSearchParams(location.hash.slice(1)).forEach((value, key) => params.set(key, value));
  }
  return params;
}

export function useView<T extends object>(
  parse: (params: URLSearchParams) => T,
  storage: "query" | "fragment" = "query",
) {
  const hydrated = useHydrated();
  const [local, set] = useState<T | null>(null);
  const initial = useMemo(
    () => parse(hydrated ? parameters(storage) : new URLSearchParams()),
    [hydrated, parse, storage],
  );
  const view = local ?? initial;
  const latest = useRef<T | null>(null);

  useEffect(() => {
    const restore = () => {
      cancelPendingUrl();
      const restored = parse(parameters(storage));
      latest.current = restored;
      set(restored);
    };
    window.addEventListener("popstate", restore);
    if (storage === "fragment") window.addEventListener("hashchange", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
    };
  }, [parse, storage]);

  function change(patch: Partial<T>) {
    const next = { ...(latest.current ?? view), ...patch };
    latest.current = next;
    set(next);
    replaceUrl((url) => {
      url.searchParams.delete("step");
      const destination = storage === "fragment" ? new URLSearchParams() : url.searchParams;
      for (const [key, value] of Object.entries(next)) {
        if (storage === "fragment") url.searchParams.delete(key);
        destination.set(key, String(value));
      }
      if (storage === "fragment") url.hash = destination.toString();
    });
  }
  return [view, change] as const;
}
