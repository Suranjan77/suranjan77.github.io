import { icons, paper, preview } from "@/lib/branding";
import type { Metadata, Viewport } from "next";
// Lesson styles (KaTeX, the notebook) live here, not in the lesson page: prefetching a
// lesson from another page would otherwise preload a stylesheet that page never applies.
import "katex/dist/katex.min.css";
import "@/viz/kit/notebook.css";
import "./site.css";
import "@/components/book/book.css";
import "@/features/tidefall/tidefall.css";
import "@/features/tidefall/notes.css";
import { fontVariables } from "./fonts";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { getAbsoluteUrl, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(getAbsoluteUrl()),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: [...siteConfig.keywords],
  authors: [{ name: siteConfig.author }],
  creator: siteConfig.author,
  category: "education",
  openGraph: {
    type: "website",
    images: [preview],
    locale: siteConfig.locale,
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    images: [preview],
    title: siteConfig.title,
    description: siteConfig.description,
  },
  robots: { index: true, follow: true },
  icons,
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: paper,
  colorScheme: "light",
};

/** Sets data-embed before first paint so ?embed=1 never flashes the site chrome. */
const embedScript = `try{if(new URLSearchParams(location.search).get("embed")==="1")document.documentElement.dataset.embed="";else if(sessionStorage.getItem("tidefall")==="on")document.documentElement.dataset.tidefall=""}catch(e){}`;

export default function SiteRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: embedScript }} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans text-ink">
        <SiteHeader />
        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
