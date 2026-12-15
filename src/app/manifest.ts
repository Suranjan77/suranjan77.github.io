import { paper } from "@/lib/branding";
import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: siteConfig.shortDescription,
    start_url: "/",
    display: "standalone",
    background_color: paper,
    theme_color: paper,
    icons: [
      { src: "/pip-192.png", sizes: "192x192", type: "image/png" },
      { src: "/pip-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
