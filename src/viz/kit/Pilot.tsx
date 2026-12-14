"use client";

import { useEffect, useState } from "react";
import CopyButton from "@/components/cosmos/CopyButton";
import "../calculus/gradients/explorer.css";
import "./pilot.css";

export function bounded(raw: string | null, fallback: number, min: number, max: number) {
  const n = Number(raw);
  return raw?.trim() && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export function useView<T extends object>(parse: (params: URLSearchParams) => T) {
  const read = () => parse(new URLSearchParams(location.search));
  const [view, set] = useState(read);
  useEffect(() => {
    const restore = () => set(parse(new URLSearchParams(location.search)));
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [parse]);
  function change(patch: Partial<T>) {
    const next = { ...view, ...patch };
    const url = new URL(location.href);
    url.searchParams.delete("step");
    for (const [key, value] of Object.entries(next)) url.searchParams.set(key, String(value));
    history.replaceState(history.state, "", url);
    set(next);
  }
  return [view, change] as const;
}

export function Embed({ title }: { title: string }) {
  const url = new URL(location.href);
  url.searchParams.set("embed", "1");
  url.hash = "";
  return <details className="grad-reference site-chrome">
    <summary>Embed this view</summary>
    <CopyButton label="Copy embed code" text={`<iframe src="${url.href.replaceAll("&", "&amp;")}" title="${title}" width="100%" height="840" style="border:0" loading="lazy"></iframe>`} />
  </details>;
}
