/**
 * Fetching a page as plain text, for the reader (docs/spec.md → Research
 * harness, "search worker"). No browser in the spike: pages that need one
 * come back empty or thin, and the run records them as such, which is
 * exactly what step 2 (the browser worker) has to beat.
 */

/** Generic on purpose: nothing about the user or the owner. */
const USER_AGENT = "Mozilla/5.0 (compatible; SteveResearch/0.1)";
const MAX_BYTES = 2_000_000;
export const MAX_TEXT = 24_000;

/** Sites that refuse or forbid automated fetching; their search snippets are enough. */
const SKIP = /(^|\.)(linkedin\.com|facebook\.com|instagram\.com|tiktok\.com)$/i;

export type Page = { url: string; ok: boolean; status?: number; reason?: string; title?: string; text: string };

export const normalizeUrl = (u: string) => {
  try {
    const url = new URL(u);
    url.hash = "";
    for (const p of [...url.searchParams.keys()]) if (/^utm_|^fbclid$|^gclid$/.test(p)) url.searchParams.delete(p);
    return url.toString().replace(/\/$/, "");
  } catch {
    return u;
  }
};

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

export function htmlToText(html: string): { title?: string; text: string } {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim();
  const text = decode(
    html
      .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<(br|p|div|li|h[1-6]|tr|section|article)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
  return { title: title ? decode(title) : undefined, text };
}

export async function fetchPage(url: string): Promise<Page> {
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    return { url, ok: false, reason: "bad url", text: "" };
  }
  if (SKIP.test(host)) return { url, ok: false, reason: "skipped (site forbids fetching)", text: "" };
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,text/plain;q=0.9,*/*;q=0.5" },
      redirect: "follow",
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return { url, ok: false, status: res.status, reason: `HTTP ${res.status}`, text: "" };
    const type = res.headers.get("content-type") ?? "";
    if (!/text\/html|text\/plain|application\/xhtml/.test(type)) {
      return { url, ok: false, status: res.status, reason: `not text (${type.split(";")[0] || "unknown"})`, text: "" };
    }
    const raw = (await res.text()).slice(0, MAX_BYTES);
    const { title, text } = /html/.test(type) ? htmlToText(raw) : { title: undefined, text: raw };
    if (text.length < 200) return { url, ok: false, status: res.status, reason: "almost no text (needs a browser?)", title, text };
    return { url, ok: true, status: res.status, title, text: text.slice(0, MAX_TEXT) };
  } catch (e: any) {
    return { url, ok: false, reason: String(e?.name === "TimeoutError" ? "timeout" : e?.message ?? e).slice(0, 120), text: "" };
  }
}
