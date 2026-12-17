import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import { FeedbackLink } from "@/components/feedback-link";
import { UserMenu } from "@/components/user-menu";
import { config } from "@/lib/config";
import { siteUrl } from "@/lib/site";
import { t } from "@/lib/strings";
import "./globals.css";

const sans = Source_Sans_3({ variable: "--font-source-sans", subsets: ["latin"], weight: ["400", "600"] });
const serif = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: t.appName, template: `%s · ${t.appName}` },
  description: t.tagline,
  openGraph: { siteName: t.appName, type: "website", title: t.appName, description: t.tagline },
  twitter: { card: "summary_large_image" },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBF6EC" },
    { media: "(prefers-color-scheme: dark)", color: "#14100C" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element -- static brand SVG, already optimal */}
              <img src="/brand/mark.svg" alt="" width={28} height={28} className="size-7" />
              <span className="font-display text-[20px] leading-none sm:text-[22px]">{t.appName}</span>
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/search" aria-label="Search" className="rounded-lg p-2 text-muted hover:bg-accent-soft hover:text-foreground">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </Link>
              <Link href="/list" aria-label="Grocery list" className="hidden rounded-lg p-2 sm:inline-flex text-muted hover:bg-accent-soft hover:text-foreground">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M9 6h11M9 12h11M9 18h11" />
                  <path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" />
                </svg>
              </Link>
              <Suspense fallback={null}>
                <UserMenu />
              </Suspense>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
          <Suspense fallback={<p className="text-muted">Loading…</p>}>{children}</Suspense>
        </main>
        <footer className="border-t border-line py-4 text-center text-[13px] text-muted">
          <p>
            Recipes are shared under {config.recipeLicence.label} · twists credit their originals ·{" "}
            <Link href="/terms" className="link">Terms</Link> ·{" "}
            <Link href="/privacy" className="link">Privacy</Link> ·{" "}
            <Suspense fallback={<a href="/feedback" className="link">Feedback</a>}>
              <FeedbackLink />
            </Suspense>
          </p>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
