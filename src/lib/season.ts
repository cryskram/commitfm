export const SEASON = 2026;

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://commitfm.vercel.app";

export const LOGIN_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function normalizeLogin(raw: string) {
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const login = decoded.replace(/^@/, "").trim().toLowerCase();
  return LOGIN_PATTERN.test(login) ? login : null;
}
