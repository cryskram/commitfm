import { loadRecord, pressAlbum, statsForViewer, summarize } from "./album";
import { genreFor } from "./genre";
import { ACCENTS } from "./palette";
import { liner } from "./liner";

export async function shareCard(login: string, clientId?: string) {
  const record = await loadRecord(login).catch(() => null);
  let stats = record ? statsForViewer(record, null) : null;
  if (!stats && clientId && record?.visibility !== "hidden") {
    stats = await pressAlbum({ login, viewer: null, clientId })
      .then((r) => r.stats)
      .catch(() => null);
  }
  if (!stats) return null;
  const meta = liner(stats);
  return {
    stats,
    meta,
    summary: summarize(stats),
    accent: ACCENTS[genreFor(stats).preset].accent,
    login: stats.login,
  };
}
