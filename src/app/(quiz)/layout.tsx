import type { Metadata, Viewport } from "next";
import { DM_Mono, Outfit, Shippori_Mincho } from "next/font/google";
import "./quiz.css";
import { getAbsoluteUrl, siteConfig } from "@/lib/site";

/*
 * Root layout for the classroom quiz (/play, /play/host, /play/privacy).
 *
 * The quiz keeps its original light look while the rest of the site is
 * redesigned, so it has its own root layout, fonts and stylesheet. Moving
 * between the quiz and the site is a full page load. The font variable names
 * and the <main> element match the old layout exactly; quiz.css relies on them.
 */

const shippori = Shippori_Mincho({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-shippori",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getAbsoluteUrl()),
  title: {
    default: "Classroom quiz",
    template: `%s | ${siteConfig.name}`,
  },
  applicationName: siteConfig.name,
  icons: {
    icon: [{ url: "/logo-favicon.svg", type: "image/svg+xml" }],
    shortcut: "/logo-favicon.svg",
    apple: "/logo-favicon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#F5F2EC",
  colorScheme: "light",
};

export default function QuizRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light">
      <body
        className={`${shippori.variable} ${outfit.variable} ${dmMono.variable} min-h-screen bg-background font-body text-on-surface antialiased`}
      >
        <main id="main-content" className="min-h-dvh min-w-0 bg-background">
          {children}
        </main>
      </body>
    </html>
  );
}
