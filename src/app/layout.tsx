import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Martian_Mono } from "next/font/google";
import { SITE_URL } from "@/lib/season";
import "./globals.css";

const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });
const martian = Martian_Mono({ variable: "--font-martian", subsets: ["latin"], axes: ["wdth"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "commitFM: your year in code, pressed to vinyl",
    template: "%s on commitFM",
  },
  description:
    "Type a GitHub username. commitFM presses that year of commits into a record you can play: the contribution graph is the drum pattern, the top language picks the genre, the username writes the melody.",
  openGraph: { siteName: "commitFM", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0f0d18",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jetbrains.variable} ${martian.variable}`}>
      <body>{children}</body>
    </html>
  );
}
