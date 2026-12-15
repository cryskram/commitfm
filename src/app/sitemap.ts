import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { wall } from "@/lib/album";
import { SITE_URL } from "@/lib/season";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const records = await wall({ limit: 1000 }).catch(() => []);
  const newest = records.reduce<Date | undefined>((d, r) => (r.updatedAt && (!d || r.updatedAt > d) ? r.updatedAt : d), undefined);
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/wall`, lastModified: newest, changeFrequency: "daily", priority: 0.8 },
    ...records.map((r) => ({
      url: `${SITE_URL}/@${r.login}`,
      lastModified: r.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
