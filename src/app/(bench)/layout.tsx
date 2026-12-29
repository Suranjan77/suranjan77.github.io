import type { Metadata } from "next";
import type { ReactNode } from "react";

// Only long-lived bookmarks and links from older handouts live under this root.
export const metadata: Metadata = {
  title: "Opening lesson · How Computers Work",
  robots: { index: false, follow: true },
};

export default function RedirectLayout({ children }: { children: ReactNode }) {
  return <html lang="en-GB"><body>{children}</body></html>;
}
