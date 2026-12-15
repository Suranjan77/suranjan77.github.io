import type { Metadata } from "next";
import { getAbsoluteUrl } from "./site";

export const paper = "#f1e8d2";

export const icons: Metadata["icons"] = {
  icon: [
    { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
    { url: "/mark.svg?v=thopa", type: "image/svg+xml", sizes: "any" },
  ],
  apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
};

export const preview = {
  url: getAbsoluteUrl("/pip-preview.png?v=thopa"),
  width: 1200,
  height: 630,
  alt: "Noise to Meaning. Thopa balances on a fitted line between scattered data points.",
};
