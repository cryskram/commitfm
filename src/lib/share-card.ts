import { loadRecord, statsForViewer, summarize } from "./album";
import { genreFor } from "./genre";
import { ACCENTS } from "./palette";

export async function shareCard(login: string) {
  const record = await loadRecord(login).catch(() => null);
  const stats = record ? statsForViewer(record, null) : null;
  if (!stats) return null;
  const vocabulary = [...stats.sample.topWords.map(([w]) => w), ...stats.languages.map((l) => l.name.toLowerCase()), stats.login].join(" ");
  return { summary: summarize(stats), accent: ACCENTS[genreFor(stats).preset].accent, login: stats.login, vocabulary };
}
