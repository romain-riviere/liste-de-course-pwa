import { AISLES } from "../data/aisles";
import { fq, norm } from "./text";
import type { AppState, Ingredient } from "../state/types";

export interface AggItem {
  k: string; name: string; e: string; a: string;
  u: Record<string, number>;
  rs: string[];
}

export function aggregate(recipes: AppState["recipes"]): AggItem[] {
  const m: Record<string, AggItem> = {};
  recipes.filter((r) => r.persons > 0).forEach((r) =>
    r.ings.forEach((i: Ingredient) => {
      const k = norm(i.name);
      const o = (m[k] ||= { k, name: i.name, e: i.e, a: i.a, u: {}, rs: [] });
      o.u[i.unit] = (o.u[i.unit] || 0) + i.qty * r.persons;
      if (!o.rs.includes(r.name)) o.rs.push(r.name);
    }),
  );
  return Object.values(m);
}

export const qtxt = (o: AggItem) =>
  Object.entries(o.u)
    .map(([u, q]) => (u ? fq(q) + " " + u : q === 1 ? "" : "×" + fq(q)))
    .filter(Boolean)
    .join(" + ");

export function toText(all: AggItem[], done: Record<string, boolean>) {
  return AISLES.map((a) => {
    const l = all.filter((i) => i.a === a.id && !done[i.k]);
    return l.length
      ? a.e + " " + a.n + "\n" + l.map((i) => "• " + i.name + (qtxt(i) ? " — " + qtxt(i) : "")).join("\n")
      : "";
  })
    .filter(Boolean)
    .join("\n\n");
}
