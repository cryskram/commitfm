import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Martian_Mono } from "next/font/google";
import Script from "next/script";
import { SITE_URL } from "@/lib/season";
import "./globals.css";

const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });
const martian = Martian_Mono({ variable: "--font-martian", subsets: ["latin"], axes: ["wdth"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "commitFM: your GitHub year in review, spinning on vinyl",
    template: "%s | commitFM",
  },
  description:
    "Your GitHub year in review as a record you can play. Type a username: the contribution graph becomes the drums, the top language picks the genre, the username writes the melody.",
  applicationName: "commitFM",
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  openGraph: { siteName: "commitFM", type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0f0d18",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jetbrains.variable} ${martian.variable}`}>
      <body>
        {children}
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "bc5848d30a9b4dbab957893b5537c2aa"}'
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}
