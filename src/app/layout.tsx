import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

function getSiteUrl(): URL {
  const rawUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (rawUrl) {
    try {
      return new URL(rawUrl);
    } catch {
      // Fall back to localhost when NEXT_PUBLIC_SITE_URL is malformed
    }
  }
  return new URL("http://localhost:3000");
}

const SITE_URL = getSiteUrl();
const SITE_TITLE =
  "Bigyan Sanjyal | Computer Engineering Student";
const SITE_DESCRIPTION =
  "Portfolio and CV of Bigyan Sanjyal, a Computer Engineering student at NCIT seeking an internship.";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fcfdff",
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: "Bigyan Sanjyal Portfolio",
  authors: [{ name: "Bigyan Sanjyal", url: SITE_URL }],
  creator: "Bigyan Sanjyal",
  keywords: [
    "Bigyan Sanjyal",
    "Computer Engineering Student",
    "Computer Engineering Internship",
    "Web Development",
    "Next.js",
    "TypeScript",
    "Computer Engineering",
    "Python",
    "Flask",
    "MySQL",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "Bigyan Sanjyal",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body
        id="top"
        className="flex min-h-dvh flex-col [font-family:var(--font-geist-sans),ui-sans-serif,system-ui,sans-serif] antialiased"
      >
        <ThemeProvider>
        {/* Skip Navigation Link for Keyboard & Screen Reader Users */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-70 focus:inline-flex focus:items-center focus:rounded-xl focus:border focus:border-sky-300 focus:bg-white/95 focus:px-4 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-sky-700 focus:shadow-lg focus:backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          Skip to main content
        </a>

        {/* Signature Optical Spectrum Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-60 h-0.5 bg-linear-to-r from-slate-950 via-sky-500 via-55% to-indigo-500"
        >
          <div className="h-3 w-full bg-linear-to-r from-transparent via-cyan-400/25 to-transparent blur-sm" />
        </div>

        {/* Precision Architectural Drafting Frame (Non-Interactive Background Chrome) */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          {/* Centered Vertical Framing Guide Rails */}
          <div className="mx-auto hidden h-full max-w-336 border-x border-slate-900/4.5 xl:block">
            <div className="relative h-full w-full">
              {/* Top-Left Registration Bracket */}
              <span className="absolute top-20 -left-px h-5 w-5 border-t border-l border-sky-500/35" />
              {/* Top-Right Registration Bracket */}
              <span className="absolute top-20 -right-px h-5 w-5 border-t border-r border-sky-500/35" />
              {/* Bottom-Left Registration Bracket */}
              <span className="absolute bottom-8 -left-px h-5 w-5 border-b border-l border-slate-400/35" />
              {/* Bottom-Right Registration Bracket */}
              <span className="absolute right-0 bottom-8 -mr-px h-5 w-5 border-r border-b border-slate-400/35" />

              {/* Subtle Mid-Axis Blueprint Ticks */}
              <span className="absolute top-1/2 -left-1.5 h-px w-3 bg-sky-500/25" />
              <span className="absolute top-1/2 -right-1.5 h-px w-3 bg-sky-500/25" />
            </div>
          </div>

          {/* Soft Porcelain Crown Sheen */}
          <div className="absolute -top-40 left-1/2 h-96 w-[min(72rem,95vw)] -translate-x-1/2 rounded-full bg-linear-to-b from-sky-400/8 via-cyan-300/4 to-transparent blur-3xl" />

          {/* Ultra-Wide Margin Coordinate Accents */}
          <div className="hidden 2xl:block">
            <span className="fixed top-24 left-5 [font-family:var(--font-geist-mono),ui-monospace,monospace] text-[10px] tracking-[0.22em] text-slate-400/70 uppercase [writing-mode:vertical-rl]">
              SYS // ML &amp; FULL-STACK
            </span>
            <span className="fixed right-5 bottom-12 [font-family:var(--font-geist-mono),ui-monospace,monospace] text-[10px] tracking-[0.22em] text-slate-400/70 uppercase [writing-mode:vertical-rl]">
              PORTFOLIO ARCHIVE
            </span>
          </div>
        </div>

        <Suspense
          fallback={
            <header
              aria-hidden="true"
              className="sticky top-0 z-50 h-16 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl"
            />
          }
        >
          <Navbar />
        </Suspense>

        <main
          id="main-content"
          tabIndex={-1}
          className="relative flex-1 focus:outline-none"
        >
          {children}
        </main>

        <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}