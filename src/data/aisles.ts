import { RAW_AISLES, PT, X } from "./raw";
import { norm, parseItem, searchKey } from "../lib/text";

export interface Aisle { id: string; n: string; e: string; c: string; i: string[] }
export interface CatItem { e: string; n: string; a: string; k: string; s: string }

const RM=new Set(["Burger buns","Pain de mie américain","Cookies américains","Céréales américaines","Tortillas","Curry en poudre","Chai","Naan","Mangue","Pâte de tomate","Piment rouge en poudre","Piments verts","Pois chiches secs","Coriandre fraîche","Menthe fraîche","Feta grecque","Agneau halal","Thon","Fèves","Haricots frijoles","Yuca","Queso","Mélange fajitas","Épices","Plats traiteur","Plats cuisinés","Plats cuisinés surgelés","Sauce salade","Gâteau","Poulet yassa","Limonade artisanale","Ravioli frais"]);
const RN:Record<string,string[]>={"Viande hachée":["🥩 Bœuf haché","🍖 Porc haché","🍖 Veau haché","🍖 Agneau haché","🦃 Dinde hachée"],"Viande à fajitas":["🍗 Poulet à fajitas","🥩 Bœuf à fajitas"],"Viande séchée":["🥩 Bœuf séché","🥩 Viande des Grisons"],"Poisson fumé":["🐟 Truite fumée","🐟 Maquereau fumé"],"Filets de poisson":["🐟 Filets de cabillaud surgelés","🐟 Filets de colin surgelés"],"Steaks":["🥩 Steaks de bœuf"],"Brochettes":["🍢 Brochettes de bœuf","🍢 Brochettes de poulet"],"Pâté":["🥩 Pâté de campagne"],"Salade":["🥬 Salade verte"],"Maquereaux":["🥫 Maquereaux en boîte"],"Raviolis":["🥫 Raviolis en boîte"],"Tarte":["🥧 Tarte aux pommes","🥧 Tarte au citron"]};

function build(): Aisle[] {
  const A: Aisle[] = RAW_AISLES.map((a) => ({ ...a, i: [...a.i] }));
  A.splice(A.findIndex((a) => a.id === "ep"), 0, { id: "pt", n: "Pâtes, riz & féculents", e: "🍝", c: "#b5651d", i: [...PT] });
  Object.entries(X).forEach(([k, v]) => A.find((a) => a.id === k)!.i.push(...v));
  A.forEach((a) => {
    a.i = a.i.flatMap((s) => {
      const n = parseItem(s).n;
      return RM.has(n) ? [] : RN[n] || [s];
    });
  });
  const pn = new Set(PT.map((s) => norm(parseItem(s).n)));
  const ep = A.find((a) => a.id === "ep")!;
  ep.i = ep.i.filter((s) => !pn.has(norm(parseItem(s).n)));
  A.forEach((a) => {
    const sn = new Set<string>();
    a.i = a.i.filter((s) => {
      const k = norm(parseItem(s).n);
      if (sn.has(k)) return false;
      sn.add(k);
      return true;
    });
  });
  return A;
}

export const AISLES = build();

export const CATALOGUE: CatItem[] = (() => {
  const out: CatItem[] = [];
  const seen = new Set<string>();
  AISLES.forEach((a) =>
    a.i.forEach((s) => {
      const p = parseItem(s);
      const k = norm(p.n);
      if (seen.has(k)) return;
      seen.add(k);
      out.push({ ...p, a: a.id, k, s: searchKey(p.n) });
    }),
  );
  return out;
})();

export const aisleOf = (id: string) => AISLES.find((a) => a.id === id) || AISLES[AISLES.length - 1];

export const guess = (name: string): CatItem | null => {
  const k = searchKey(name);
  return (
    CATALOGUE.find((c) => c.s === k) ||
    CATALOGUE.find((c) => k.length > 3 && (c.s.includes(k) || k.includes(c.s))) ||
    null
  );
};
