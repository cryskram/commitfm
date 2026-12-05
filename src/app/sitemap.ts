import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { wall } from "@/lib/album";
import { SITE_URL } from "@/lib/season";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/wall`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
  ];
  const records = await wall({ limit: 1000 }).catch(() => []);
  return [
    ...pages,
    ...records.map((r) => ({
      url: `${SITE_URL}/@${r.login}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
