import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "commitFM",
    short_name: "commitFM",
    description: "Your year in code, spinning on vinyl. Turn a GitHub year into a song, a persona and a shareable card.",
    start_url: "/",
    display: "standalone",
    background_color: "#0f0d18",
    theme_color: "#0f0d18",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
