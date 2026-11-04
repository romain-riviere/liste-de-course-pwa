import { CATALOGUE, type CatItem } from "../data/aisles";
import { searchKey } from "./text";

const stem = (t: string) => (t.length > 4 && /[sx]$/.test(t) ? t.slice(0, -1) : t);

const rank = (a: { c: CatItem; score: number }, b: { c: CatItem; score: number }) =>
  a.score - b.score || a.c.n.length - b.c.n.length || a.c.n.localeCompare(b.c.n, "fr");

export function search(query: string, limit = 8): CatItem[] {
  const tokens = searchKey(query).split(" ").filter(Boolean).map(stem);
  if (!tokens.length) return [];
  const byPrefix: { c: CatItem; score: number }[] = [];
  const bySubstring: { c: CatItem; score: number }[] = [];
  for (const c of CATALOGUE) {
    if (!tokens.every((t) => c.s.includes(t))) continue;
    const words = c.s.split(" ");
    const score = c.s.startsWith(tokens[0]) ? -1 : 0;
    const entry = { c, score };
    (tokens.every((t) => words.some((w) => w.startsWith(t))) ? byPrefix : bySubstring).push(entry);
  }
  const hits = byPrefix.length ? byPrefix : bySubstring;
  return hits.sort(rank).slice(0, limit).map((h) => h.c);
}
