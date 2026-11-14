import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { connection } from "next/server";
import { FaFacebook, FaWhatsapp } from "react-icons/fa";
import { BrandMark } from "@/components/brand-mark";
import { QueryProvider } from "@/components/query-provider";
import { SiteHeader, SiteHeaderFallback } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import {
  defaultTitle,
  resolveSiteUrl,
  robotsFor,
  siteDescription,
  siteName,
} from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: await resolveSiteUrl(),
    title: {
      default: defaultTitle,
      template: `%s | ${siteName}`,
    },
    description: siteDescription,
    applicationName: siteName,
    authors: [{ name: siteName, url: "/" }],
    creator: siteName,
    publisher: siteName,
    category: "entertainment",
    keywords: [
      siteName,
      "anime",
      "watch anime",
      "anime series",
      "anime movies",
      "anime episodes",
    ],
    robots: robotsFor(true),
    alternates: { canonical: "/" },
    openGraph: {
      title: defaultTitle,
      description: siteDescription,
      url: "/",
      siteName,
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: siteDescription,
    },
  };
}

async function RequestConnection() {
  await connection();
  return null;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <Suspense fallback={null}>
              <RequestConnection />
            </Suspense>
            <Suspense fallback={<SiteHeaderFallback />}>
              <SiteHeader />
            </Suspense>
            {children}
          </QueryProvider>
          <footer className="mt-auto border-t bg-card">
            <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
                <div className="min-w-0">
                  <p className="flex items-center gap-2.5 text-lg font-semibold tracking-tight sm:text-xl">
                    <BrandMark className="size-8 sm:size-9" />
                    <span>
                      Anime<span className="text-primary">Flix</span>
                    </span>
                  </p>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                    Series and films from the catalog, ready when you are.
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold">Follow Us</p>
                  <div className="mt-3 flex gap-3">
                    <a
                      href="https://www.facebook.com/profile.php?id=61595728592791"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Facebook"
                      className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
                    >
                      <FaFacebook className="size-5" aria-hidden="true" />
                    </a>
                    <a
                      href="https://wa.me/2120698522728"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="WhatsApp"
                      className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
                    >
                      <FaWhatsapp className="size-5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
              <div className="mt-6 border-t pt-5 text-center sm:mt-8 sm:pt-6">
                <p className="mx-auto max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  This website does not retain any files on its server. Rather, it
                  solely provides links to media content hosted by third-party
                  services.
                </p>
                <p className="mt-3 text-sm text-muted-foreground">
                  © 2026 AnimeFlix. All rights reserved.
                </p>
              </div>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
