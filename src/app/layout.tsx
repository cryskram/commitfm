import type { Metadata, Viewport } from "next";
import { Anybody, Newsreader } from "next/font/google";
import { SITE_URL } from "@/lib/season";
import "./globals.css";

const anybody = Anybody({
  variable: "--font-anybody",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "commitFM: your year in code, pressed to vinyl",
    template: "%s on commitFM",
  },
  description:
    "Type a GitHub username. commitFM turns that year of commits into a song: the contribution graph is the drum pattern, the top language picks the genre, the username writes the melody.",
  openGraph: { siteName: "commitFM", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#3255a4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anybody.variable} ${newsreader.variable}`}>
      <body>{children}</body>
    </html>
  );
}
