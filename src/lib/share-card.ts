import { publicRecord, statsForViewer, summarize } from "./album";
import { genreFor } from "./genre";
import { ACCENTS } from "./palette";
import { liner } from "./liner";

export async function shareCard(login: string) {
  const record = await publicRecord(login).catch(() => null);
  const stats = record ? statsForViewer(record, null) : null;
  if (!stats) return null;
  return {
    stats,
    meta: liner(stats),
    summary: summarize(stats),
    accent: ACCENTS[genreFor(stats).preset].accent,
    login: stats.login,
  };
}
