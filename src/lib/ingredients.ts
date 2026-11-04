import { aisleOf, guess } from "../data/aisles";
import { fq, norm, step } from "./text";
import type { Ingredient } from "../state/types";

export function addIngredient(
  ings: Ingredient[],
  rawName: string,
  e?: string | null,
  a?: string | null,
): { ings: Ingredient[]; msg: string } | null {
  const name = rawName.trim();
  if (!name) return null;
  const ex = ings.find((i) => norm(i.name) === norm(name));
  if (ex) {
    const qty = +(ex.qty + step(ex.unit)).toFixed(2);
    return {
      ings: ings.map((i) => (i === ex ? { ...i, qty } : i)),
      msg: ex.name + " : " + fq(qty) + (ex.unit ? " " + ex.unit : ""),
    };
  }
  const g = guess(name);
  const ai = a || (g ? g.a : "dv");
  const [qty, unit] = ai === "pt" ? [250, "g"] : ai === "bq" ? [1, "L"] : [1, ""];
  return {
    ings: [...ings, { name: name[0].toUpperCase() + name.slice(1), e: e || (g ? g.e : aisleOf(ai).e), a: ai, qty, unit }],
    msg: "Ajouté : " + name,
  };
}
