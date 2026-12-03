import { loadRecord, statsForViewer, summarize } from "./album";
import { genreFor } from "./genre";
import { INKS } from "./palette";

export async function shareCard(login: string) {
  const record = await loadRecord(login).catch(() => null);
  const stats = record ? statsForViewer(record, null) : null;
  if (!stats) return null;
  const summary = summarize(stats);
  return { summary, inks: INKS[genreFor(stats).preset], login: stats.login };
}
