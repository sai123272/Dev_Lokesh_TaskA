export type FAQ = { id: string; title: string; body: string };

const STOPWORDS = new Set([
  "the","a","an","and","or","to","of","in","on","by","for","with","is","are","was","were","be","as","at","from"
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter((t) => !STOPWORDS.has(t));
}

function countOccurrences(hay: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let idx = 0;
  while ((idx = hay.indexOf(needle, idx)) !== -1) {
    count++;
    idx += needle.length;
  }
  return count;
}

export function scoreAndRank(query: string, faqs: FAQ[]): (FAQ & { __score: number })[] {
  const rawQuery = query.trim().toLowerCase();
  const qTokens = tokenize(rawQuery);
  const phrase = rawQuery;

  const results = faqs.map((f) => {
    const titleL = f.title.toLowerCase();
    const bodyL = f.body.toLowerCase();
    const full = `${titleL} ${bodyL}`;

    // base term-frequency scoring
    let score = 0;
    for (const tok of qTokens) {
      const tfFull = countOccurrences(full, tok);
      const tfTitle = countOccurrences(titleL, tok);
      score += tfFull; // count in whole doc
      score += tfTitle; // slight extra weight for title token
    }

    // phrase boosts to satisfy acceptance criteria (e.g., "trust badges")
    if (phrase && full.includes(phrase)) score += 5;
    if (phrase && titleL.includes(phrase)) score += 8; // stronger if phrase in title

    return { ...f, __score: score };
  });

  // order by score desc, then title asc as a stable tiebreaker
  return results
    .filter((r) => r.__score > 0)
    .sort((a, b) => (b.__score - a.__score) || a.title.localeCompare(b.title));
}

export function makeSnippet(query: string, text: string, window = 80): string {
  const t = text;
  const q = query.trim().toLowerCase();
  const tokens = tokenize(q);

  // find first match position (phrase first, then any token)
  let idx = t.toLowerCase().indexOf(q);
  if (idx === -1) {
    for (const tok of tokens) {
      idx = t.toLowerCase().indexOf(tok);
      if (idx !== -1) break;
    }
  }

  if (idx === -1) {
    return t.length > window ? `${t.slice(0, window)}…` : t;
  }

  const start = Math.max(0, idx - Math.floor(window / 2));
  const end = Math.min(t.length, idx + q.length + Math.floor(window / 2));
  const prefix = start > 0 ? "…" : "";
  const suffix = end < t.length ? "…" : "";
  return `${prefix}${t.slice(start, end)}${suffix}`;
}

export function buildSummary(items: { title: string; snippet: string }[]): string {
  // Simple 2–3 sentence summary stitched from titles and snippets (no LLMs)
  const parts = items.map((i) => i.title);
  const lead = parts.length
    ? `Top results: ${parts.join(", ")}.`
    : "No relevant results.";
  const detail = items
    .map((i) => i.snippet.replace(/\s+/g, " ").trim())
    .slice(0, 2)
    .join(" ");
  return `${lead} ${detail}`.trim();
}