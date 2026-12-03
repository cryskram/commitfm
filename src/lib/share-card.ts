import { loadRecord, statsForViewer, summarize } from "./album";
import { genreFor } from "./genre";
import { STRIPES } from "./palette";

export async function shareCard(login: string) {
  const record = await loadRecord(login).catch(() => null);
  const stats = record ? statsForViewer(record, null) : null;
  if (!stats) return null;
  return { summary: summarize(stats), stripe: STRIPES[genreFor(stats).preset].stripe, login: stats.login };
}
