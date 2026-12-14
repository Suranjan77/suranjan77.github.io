"use client";

export { useView } from "./useView";
export { useHydrated } from "./urlStore";
import CopyButton from "@/components/cosmos/CopyButton";
import "../calculus/gradients/explorer.css";
import "./pilot.css";

export function bounded(raw: string | null, fallback: number, min: number, max: number) {
  const n = Number(raw);
  return raw?.trim() && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export function Embed({ title }: { title: string }) {
  return <details className="grad-reference site-chrome">
    <summary>Embed this view</summary>
    <CopyButton
      label="Copy embed code"
      getText={() => {
        const url = new URL(location.href);
        url.searchParams.set("embed", "1");
        url.hash = "";
        return `<iframe src="${url.href.replaceAll("&", "&amp;")}" title="${title}" width="100%" height="840" style="border:0" loading="lazy"></iframe>`;
      }}
    />
  </details>;
}
