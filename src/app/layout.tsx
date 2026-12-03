import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono, Martian_Mono, Michroma, Reenie_Beanie, Share_Tech_Mono } from "next/font/google";
import { SITE_URL } from "@/lib/season";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"], display: "swap" });
const michroma = Michroma({ variable: "--font-michroma", subsets: ["latin"], weight: "400", display: "swap" });
const reenie = Reenie_Beanie({ variable: "--font-reenie", subsets: ["latin"], weight: "400", display: "swap" });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });
const martian = Martian_Mono({ variable: "--font-martian", subsets: ["latin"], axes: ["wdth"], display: "swap" });
const shareTech = Share_Tech_Mono({ variable: "--font-sharetech", subsets: ["latin"], weight: "400", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "commitFM: your year in code, on a mixtape",
    template: "%s on commitFM",
  },
  description:
    "Type a GitHub username. commitFM turns that year of commits into a song on a mixtape: the contribution graph is the drum pattern, the top language picks the genre, the username writes the melody.",
  openGraph: { siteName: "commitFM", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0e1016",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${michroma.variable} ${reenie.variable} ${shareTech.variable} ${jetbrains.variable} ${martian.variable}`}>
      <body>{children}</body>
    </html>
  );
}
